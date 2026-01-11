#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use rfd::AsyncFileDialog;
use std::fs;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use tauri::Emitter;

#[derive(Deserialize)]
struct ConvertRequest {
    src: String,
    dest_dir: String,
    out_name: String,
}

#[derive(Serialize)]
struct ConvertResult {
    ok: bool,
    output_path: String,
    error: Option<String>,
}

#[tauri::command]
async fn convert_file(window: tauri::Window, req: ConvertRequest) -> Result<ConvertResult, String> {
    // Basic validation before spawning converter
    if req.src.trim().is_empty() {
        return Err("Source file is required".into());
    }
    if req.dest_dir.trim().is_empty() {
        return Err("Destination folder is required".into());
    }
    if req.out_name.trim().is_empty() {
        return Err("Output filename is required".into());
    }

    let allowed_exts = [
        "pdf", "docx", "xlsx", "xls", "pptx", "html", "xml", "json", "csv", "txt", "ipynb",
        "epub", "msg", "zip", "jpg", "jpeg", "png", "gif", "wav", "mp3",
    ];

    let ext_ok = Path::new(&req.src)
        .extension()
        .and_then(|s| s.to_str())
        .map(|s| s.to_lowercase())
        .map(|s| allowed_exts.iter().any(|allowed| *allowed == s))
        .unwrap_or(false);

    if !ext_ok {
        return Err("Unsupported extension".into());
    }

    let output_path = format!("{}/{}.md", req.dest_dir.trim_end_matches('/'), req.out_name);

    let binary_path = resolve_binary_path()?;
    let output_parent = Path::new(&req.dest_dir);
    fs::create_dir_all(output_parent)
        .map_err(|e| format!("Failed to ensure destination folder exists: {e}"))?;

    let _ = window.emit("log", format!("Converter binary: {}", binary_path.display()));
    let _ = window.emit("log", "Starting conversion...");
    let _ = window.emit("log", format!("Source: {}", req.src));
    let _ = window.emit("log", format!("Output: {}", &output_path));

    let window_for_logs = window.clone();
    let src_for_child = req.src.clone();
    let output_for_child = output_path.clone();

    let status = tauri::async_runtime::spawn_blocking(move || -> Result<std::process::ExitStatus, String> {
        let mut cmd = Command::new(&binary_path);
        cmd.arg(&src_for_child)
            .arg("-o")
            .arg(&output_for_child)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());

        let mut child = cmd
            .spawn()
            .map_err(|e| format!("Failed to launch converter: {e}"))?;

        if let Some(stdout) = child.stdout.take() {
            let reader = BufReader::new(stdout);
            for line in reader.lines() {
                if let Ok(line) = line {
                    let _ = window_for_logs.emit("log", format!("[stdout] {line}"));
                }
            }
        }

        if let Some(stderr) = child.stderr.take() {
            let reader = BufReader::new(stderr);
            for line in reader.lines() {
                if let Ok(line) = line {
                    let _ = window_for_logs.emit("log", format!("[stderr] {line}"));
                }
            }
        }

        child
            .wait()
            .map_err(|e| format!("Failed to wait on converter: {e}"))
    })
    .await
    .map_err(|e| format!("Task join error: {e}"))??;

    if !status.success() {
        return Err(format!("Converter exited with status: {}", status));
    }

    Ok(ConvertResult { ok: true, output_path, error: None })
}

#[tauri::command]
async fn pick_source(start_dir: Option<String>) -> Result<Option<String>, String> {
    open_file_dialog(start_dir).await
}

#[tauri::command]
async fn pick_destination(start_dir: Option<String>) -> Result<Option<String>, String> {
    open_folder_dialog(start_dir).await
}

async fn open_file_dialog(start_dir: Option<String>) -> Result<Option<String>, String> {
    let mut builder = AsyncFileDialog::new();
    if let Some(dir) = start_dir {
        if !dir.trim().is_empty() {
            builder = builder.set_directory(dir);
        }
    }

    let file = builder.pick_file().await;
    Ok(file.map(|f| p_to_string(f.path().to_path_buf())))
}

async fn open_folder_dialog(start_dir: Option<String>) -> Result<Option<String>, String> {
    let mut builder = AsyncFileDialog::new();
    if let Some(dir) = start_dir {
        if !dir.trim().is_empty() {
            builder = builder.set_directory(dir);
        }
    }

    let folder = builder.pick_folder().await;
    Ok(folder.map(|f| p_to_string(f.path().to_path_buf())))
}

fn p_to_string(p: PathBuf) -> String {
    p.to_string_lossy().to_string()
}

fn resolve_binary_path() -> Result<PathBuf, String> {
    let bin_name = if cfg!(target_os = "windows") {
        "markitdown-bin.exe"
    } else {
        "markitdown-bin"
    };

    let os_dir = match std::env::consts::OS {
        "windows" => "windows",
        "macos" => "macos",
        _ => "linux",
    };

    let mut candidates = Vec::new();

    if let Ok(current_exe) = std::env::current_exe() {
        if let Some(parent) = current_exe.parent() {
            match std::env::consts::OS {
                "macos" => {
                    if let Some(contents) = parent.parent() {
                        candidates.push(
                            contents
                                .join("Resources")
                                .join("binaries")
                                .join(os_dir)
                                .join(bin_name),
                        );
                    }
                }
                _ => {
                    candidates.push(parent.join("binaries").join(os_dir).join(bin_name));
                }
            }
        }
    }

    candidates.push(
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("binaries")
            .join(os_dir)
            .join(bin_name),
    );

    for candidate in candidates {
        if candidate.exists() {
            return Ok(candidate);
        }
    }

    Err("Converter binary not found. Place it under src-tauri/binaries/<os>/markitdown-bin".into())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![convert_file, pick_source, pick_destination])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
