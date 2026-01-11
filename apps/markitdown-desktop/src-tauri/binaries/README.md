# markitdown converter binary

Place the platform-specific PyInstaller build of the markitdown CLI here so the Tauri app can run conversions offline.

Expected layout:
- macOS: `binaries/macos/markitdown-bin`
- Windows: `binaries/windows/markitdown-bin.exe`
- Linux: `binaries/linux/markitdown-bin`

Build example (from the markitdown package):
```
pyinstaller --onefile -n markitdown-bin -p packages/markitdown/src packages/markitdown/src/markitdown/__main__.py
```
Then copy the resulting binary into the folder for your OS before running `npm run tauri:build`.

When the binary is present, set `bundle.resources` in `src-tauri/tauri.conf.json` to include `"binaries/**"` so the file is packaged into the app bundle.
