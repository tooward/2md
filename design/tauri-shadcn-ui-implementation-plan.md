# Tauri + shadcn/ui Implementation Plan

## Phase 0 — Prereqs and Alignment (done)
- CLI flags confirmed (from `markitdown` entry point): `-o/--output`, `-x/--extension`, `-m/--mime-type`, `-c/--charset`, `-d/--use-docintel`, `-e/--endpoint`, `-p/--use-plugins`, `--list-plugins`, `--keep-data-uris`, positional `filename`, plus `-v/--version`.
- Supported formats (built-ins inferred from converters): pdf, docx, xlsx, xls, pptx, html, rss, wikipedia pages, youtube urls, ipynb, bing serp html, pdf, audio (wav/mp3 for transcription), images (metadata + OCR), csv, epub, outlook .msg, zip (iterates contents), plain text, generic html. (Doc Intel adds remote OCR when enabled.)
- Overwrite behavior decision: prompt before overwrite; allow user to cancel or confirm. (Auto-append not default.)
- Frontend stack locked: React + shadcn/ui + Tailwind via Vite (Tauri default template).
- Tooling baseline: Rust stable, Node LTS with pnpm (or npm/yarn), Python 3.10+ for PyInstaller builds.
- Testing checkpoint: markitdown CLI smoke test on a sample file still needed when running locally (not executed here).

## Phase 1 — Frontend Scaffold (shadcn/ui) (done)
- Scaffolded Tauri + React + Vite app with shadcn/ui primitives under `apps/markitdown-desktop`.
- Added Tailwind config, shadcn-like UI components (Button, Input, Card, Label, Form helpers, ScrollArea, Badge, Separator), and base theme tokens.
- Built static form page with validation-only mock flow: source file path, destination folder, output filename, convert button gated by validation, status/log panel with mock messages.
- Note: File/folder pickers and converter invocation are placeholders until Phase 2 wiring; mock status/log for now.
- Testing checkpoint: pending (run unit/UI smoke after dependency install).

## Phase 2 — Rust Command Layer (no Python yet) (done)
- Added mocked `convert_file` Tauri command with input validation (source, dest, filename, extension allowlist) and mock log emits; returns success payload without spawning converter.
- Wired frontend to Tauri: file/folder pickers via Tauri dialogs, invoke mocked command, stream log events, status handling, reset, and validation gating on Convert.
- Testing checkpoint: pending (run app and smoke UI after deps install; add Rust unit for validation later).

## Phase 3 — Integrate Real Converter Binary
- Build PyInstaller onefile of markitdown CLI per OS: `pyinstaller --onefile -n markitdown-bin path/to/cli_entry.py`.
- Place binaries under `src-tauri/binaries/{macos,windows,linux}/`; add to `tauri.conf.json` bundle resources.
- Update Rust command to resolve platform binary, build output path, ensure parent exists, and spawn child with piped stdout/stderr; emit log lines to UI.
- Testing checkpoint: On each platform, run `pnpm tauri dev` and convert sample files (docx/pdf/html/csv) to confirm success; add Rust integration test gated by `#[cfg(test)]` with a tiny fixture if feasible (or script-level smoke).

## Phase 4 — UX Polish and Error Handling
- Implement overwrite confirmation modal; prevent empty filename; trim whitespace; enforce `.md` extension.
- Add log panel with ScrollArea + Badge for status; show spinner while running; disable controls during work.
- Optional: Open-folder button post-success using Tauri shell API; tooltip/truncation for long paths.
- Testing checkpoint: Frontend tests for overwrite flow, disabled states, and log rendering; manual smoke for long paths and cancellation behavior (if added).

## Phase 5 — Persistence and Quality Gates
- Add config store for last-used paths/recent files (Tauri store or filesystem config).
- Add basic telemetry-free analytics (optional) or at least error logging to file.
- Lint/format hooks: eslint/prettier/tailwind lint; Rust fmt/clippy; Python fmt (if needed for build scripts).
- Testing checkpoint: CI pipeline running JS tests, Rust tests, lint, and a scriptable smoke conversion using a tiny fixture.

## Phase 6 — Packaging and Release
- Ensure execute bit on macOS/Linux binaries; handle Windows `.exe` resolution.
- `pnpm tauri build` per OS; verify bundle includes binaries and resources.
- Produce installers (dmg/msi/appimage) and publish checksums.
- Testing checkpoint: Manual install/run on clean VMs per OS with sample conversions; confirm log output and overwrite prompt.

## Phase 7 — Stretch (Optional)
- Tabs for Log | Preview (render markdown preview after success).
- Cancel button to kill child process; surface partial log.
- Theming toggle (light/dark) using shadcn tokens.

## Ongoing Test Matrix
- Formats: docx, pdf, html, csv, txt (and any others supported).
- Paths: long paths, spaces, Unicode filenames; destinations without write permission (expect failure UI).
- OS: macOS, Windows, Linux; verify resource resolution and exec bit behavior.

## Work Breakdown Modules
- Frontend UI: form + validation + state machine; log panel component.
- Rust bridge: command validation, process spawn, log streaming, result mapping.
- Packaging: PyInstaller build scripts, resource wiring in Tauri config.
- QA/CI: fixtures, scripted smoke, lint/test workflows.
