# Tauri + shadcn/ui Desktop Wrapper Plan

## Goals
- Ship a cross-platform desktop wrapper for markitdown using Tauri.
- Keep Python converter logic unchanged; call a bundled PyInstaller onefile binary.
- Use a modern, consistent UI via shadcn/ui (React + Tailwind) in the Tauri frontend.
- Minimal surface: pick source file, pick destination folder, choose output filename, run conversion, show status/logs.

## Architecture Overview
- **Frontend (React + shadcn/ui + Tailwind)**: Form for file/folder selection, filename input, Convert button, status/log panel, optional open-folder action.
- **Tauri Rust layer**: Exposes commands (e.g., `convert_file`) that spawn the bundled Python converter binary with validated arguments; streams stdout/stderr back to UI events.
- **Bundled converter**: PyInstaller-built onefile binary of markitdown CLI; platform-specific binaries shipped in the Tauri bundle resources.

## Data Flow
1) User selects source file (Tauri dialog) and destination folder; enters output filename (no extension or enforced `.md`).
2) UI validates: non-empty filename, allowed source extension (match converter capabilities), destination exists, warn on overwrite.
3) UI invokes Tauri command `convert_file` with `{ src, dest_dir, out_name }`.
4) Rust command resolves platform-specific converter binary path from resources, builds final output path, ensures parent exists, and spawns process with piped stdout/stderr (no shell).
5) Rust streams lines to frontend via window events (e.g., `log` channel). On exit, returns `{ ok, output_path, error? }`.
6) UI updates status, re-enables controls; optionally offers "Open folder".

## Frontend Structure (shadcn/ui)
- Layout: single card centered with constrained width.
- Components:
  - **Header**: App name + short description.
  - **Form card**: shadcn `Card` with `Input` for filename, `Button` for file picker, `Button` for folder picker, helper text showing chosen paths.
  - **Actions**: Primary `Button` for Convert (disabled when busy), secondary for Open Folder (enabled on success).
  - **Status panel**: `Textarea` or `ScrollArea` showing streamed logs; badge for success/failure; small spinner during work.
- Styling notes:
  - Use Tailwind via shadcn setup; keep spacing generous, avoid cramped rows.
  - Show path summaries with truncation and tooltips.
  - Validation errors displayed inline under fields using `FormMessage`.

## Rust Command Sketch
- Command `convert_file(app_handle, src: String, dest_dir: String, out_name: String) -> Result<ConvertResult, String>`.
- Determine binary per OS using `app_handle.path_resolver().resolve_resource("binaries/{platform}/markitdown-bin[.exe]")`.
- Build `output_path = dest_dir / format!("{out_name}.md")`; ensure parent exists; optionally check overwrite flag.
- Spawn child with `Command::new(bin_path).args(["--input", src, "--output", output_path])` (adapt flags to actual CLI).
- Pipe stdout/stderr; forward lines via `Window::emit("log", line)`.
- On completion, return result struct `{ ok: bool, output_path: String, error: Option<String> }`.

## Packaging Steps
1) Build per-OS PyInstaller binary from the Python CLI: `pyinstaller --onefile -n markitdown-bin path/to/cli_entry.py`.
2) Place outputs under `src-tauri/binaries/{macos,windows,linux}/` and add to `tauri.conf.json` `bundle.resources`.
3) Frontend: install shadcn/ui + Tailwind; generate base components (Button, Input, Card, Form, Textarea, ScrollArea, Badge, Tooltip, Separator, Spinner if desired).
4) `pnpm tauri build` (or npm/yarn) on each target OS to produce installers; ensure execute bit on macOS/Linux binaries.

## Validation and Safety
- Enforce allowed extensions before invoking converter.
- Normalize paths; keep destination within chosen folder; no shell execution.
- If overwrite detected, prompt confirmation in UI before calling Rust command.
- Handle process errors: missing binary, non-zero exit, stderr snippets shown to user.

## Stretch Ideas
- Remember last used paths (config store) and recent files list.
- Markdown preview after conversion using shadcn `Tabs` (Log | Preview).
- Cancellable conversions (kill child process on cancel button).
- Theming toggle (light/dark) using shadcn theme tokens.

## Next Steps
- Confirm CLI entry point and required flags for markitdown binary.
- Decide on overwrite behavior (auto-append vs prompt).
- Generate shadcn/ui components and scaffold the React form + log panel.
- Implement and test `convert_file` command with streaming logs on one platform, then repeat per OS.
