# MarkItDown Desktop

[![Built by AutoGen Team](https://img.shields.io/badge/Built%20by-AutoGen%20Team-blue)](https://github.com/microsoft/autogen)

A cross-platform desktop GUI application for converting various file formats to Markdown, built on top of the [MarkItDown Python library](https://github.com/microsoft/markitdown). This application provides an intuitive interface for converting documents, spreadsheets, presentations, PDFs, images, and more to Markdown format—perfect for preparing content for LLMs and text analysis pipelines.

## About

MarkItDown Desktop is a native desktop wrapper around Microsoft's MarkItDown utility, providing a user-friendly graphical interface for file conversion. Built with [Tauri](https://tauri.app/) and React, it offers a lightweight, secure, and fast desktop experience while leveraging the powerful conversion capabilities of the underlying Python library.

### What is MarkItDown?

MarkItDown is a lightweight Python utility developed by Microsoft's AutoGen team for converting various files to Markdown for use with LLMs and related text analysis pipelines. It focuses on preserving important document structure and content as Markdown (including: headings, lists, tables, links, etc.) while maintaining compatibility with modern language models that natively understand Markdown formatting.

### Supported File Formats

MarkItDown Desktop supports the conversion from:

### Supported File Formats

MarkItDown Desktop supports the conversion from:

- PDF (.pdf)
- PowerPoint (.pptx)
- Word (.docx)
- Excel (.xlsx)
- Images (.jpg, .png, etc. - EXIF metadata and OCR)
- Audio (.wav, .mp3 - EXIF metadata and speech transcription)
- HTML (.html)
- Text-based formats (.csv, .json, .xml)
- ZIP files (.zip - iterates over contents)
- EPub (.epub)
- Jupyter Notebooks (.ipynb)
- Outlook Messages (.msg)
- RSS feeds (.xml, .rss)
- ... and more!

## Features

- **Native Desktop Experience**: Fast, lightweight desktop application built with Tauri
- **Simple Interface**: Intuitive file and folder pickers with drag-and-drop support
- **Real-time Status**: Live conversion progress and detailed error reporting
- **Cross-platform**: Works on macOS, Windows, and Linux
- **Secure**: Runs locally with no network requirements
- **Single Executable**: Self-contained application with no external dependencies

## Installation

### Download Pre-built Binaries

Download the latest release for your platform:

- **macOS**: Download the `.dmg` file from the releases page
- **Windows**: Download the `.msi` or `.exe` installer (coming soon)
- **Linux**: Download the `.AppImage` or `.deb` package (coming soon)

### Building from Source

#### Prerequisites

- **Node.js** 18+ and npm
- **Rust** 1.70+ (install via [rustup](https://rustup.rs/))
- **Python** 3.10+ with pip
- Platform-specific dependencies:
  - **macOS**: Xcode Command Line Tools
  - **Windows**: Microsoft C++ Build Tools
  - **Linux**: Development libraries (webkit2gtk, libssl-dev, etc.)

#### Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/microsoft/markitdown.git
   cd markitdown
   ```

2. **Install Node dependencies**:
   ```bash
   cd apps/markitdown-desktop
   npm install
   ```

3. **Create Python virtual environment and install dependencies**:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   pip install -e ../../packages/markitdown[all]
   ```

4. **Build the standalone CLI binary**:
   ```bash
   # Install PyInstaller
   pip install pyinstaller
   
   # Create wrapper script
   cat > markitdown_cli.py << 'EOF'
   import sys
   from markitdown.__main__ import main
   sys.exit(main())
   EOF
   
   # Build binary (macOS example)
   pyinstaller --onefile markitdown_cli.py \
     --add-data "$(python -c 'import magika; import os; print(os.path.dirname(magika.__file__))')/models:magika/models" \
     --add-data "$(python -c 'import magika; import os; print(os.path.dirname(magika.__file__))')/config:magika/config"
   
   # Copy binary to appropriate location
   mkdir -p src-tauri/binaries/macos
   cp dist/markitdown_cli src-tauri/binaries/macos/markitdown-bin
   chmod +x src-tauri/binaries/macos/markitdown-bin
   ```

   **For Windows**:
   ```bash
   # Build on Windows
   mkdir src-tauri\binaries\windows
   pyinstaller --onefile markitdown_cli.py --add-data "...\magika\models;magika\models" --add-data "...\magika\config;magika\config"
   copy dist\markitdown_cli.exe src-tauri\binaries\windows\markitdown-bin.exe
   ```

   **For Linux**:
   ```bash
   # Build on Linux
   mkdir -p src-tauri/binaries/linux
   pyinstaller --onefile markitdown_cli.py --add-data ".../magika/models:magika/models" --add-data ".../magika/config:magika/config"
   cp dist/markitdown_cli src-tauri/binaries/linux/markitdown-bin
   chmod +x src-tauri/binaries/linux/markitdown-bin
   ```

5. **Run in development mode**:
   ```bash
   npm run tauri:dev
   ```

6. **Build for production**:
   ```bash
   npm run tauri:build
   ```
   
   The built application will be in `src-tauri/target/release/bundle/`:
   - **macOS**: `.dmg` and `.app` in `dmg/` and `macos/`
   - **Windows**: `.msi` and `.exe` in `msi/` and `nsis/`
   - **Linux**: `.AppImage` and `.deb` in `appimage/` and `deb/`

## Usage

1. **Launch the application**
2. **Select a source file** using the "File" button or enter the path manually
3. **Choose a destination folder** using the "Output" button
4. **Optionally specify an output filename** (defaults to `converted.md`)
5. **Click "Convert"** to process the file
6. View the conversion status and click on any errors for detailed logs

## Project Structure

```
markitdown/
├── packages/
│   ├── markitdown/              # Original Python library
│   ├── markitdown-mcp/          # MCP server integration
│   └── markitdown-sample-plugin/ # Plugin example
└── apps/
    └── markitdown-desktop/      # Desktop GUI application
        ├── src/                 # React frontend (TypeScript)
        ├── src-tauri/           # Rust backend
        │   ├── src/             # Tauri commands and logic
        │   └── binaries/        # Platform-specific CLI binaries
        └── package.json
```

## Multi-Platform Distribution

### Building for All Platforms

Tauri applications must be built on their target platform. To create binaries for all platforms:

**Option 1: Manual Build on Each Platform**
- Build on macOS for macOS binaries
- Build on Windows for Windows binaries  
- Build on Linux for Linux binaries

**Option 2: GitHub Actions (Recommended)**
Create a `.github/workflows/build.yml` that uses matrix builds:
```yaml
strategy:
  matrix:
    os: [macos-latest, windows-latest, ubuntu-latest]
runs-on: ${{ matrix.os }}
```

### Platform-Specific Notes

- **macOS**: Requires code signing for distribution outside the App Store
- **Windows**: Consider signing the executable to avoid SmartScreen warnings
- **Linux**: AppImage is the most universal format; also consider Snap/Flatpak

## Attribution

This desktop application is built on top of [MarkItDown](https://github.com/microsoft/markitdown), a Python utility developed by Microsoft's AutoGen team. All file conversion functionality is provided by the MarkItDown library.

**MarkItDown Core Library**:
- Repository: https://github.com/microsoft/markitdown
- PyPI: https://pypi.org/project/markitdown/
- License: MIT

For command-line usage, Python API, or to integrate MarkItDown into your own applications, please refer to the original [MarkItDown documentation](https://github.com/microsoft/markitdown/tree/main/packages/markitdown).

## Why Markdown?

Markdown is extremely close to plain text, with minimal markup or formatting, but still provides a way to represent important document structure. Mainstream LLMs, such as OpenAI's GPT-4o, natively "_speak_" Markdown, and often incorporate Markdown into their responses unprompted. This suggests that they have been trained on vast amounts of Markdown-formatted text, and understand it well. As a side benefit, Markdown conventions are also highly token-efficient.

## Related Projects

- **[MarkItDown CLI & Python Library](./packages/markitdown/)** - Command-line tool and Python API
- **[MarkItDown MCP Server](./packages/markitdown-mcp/)** - Model Context Protocol integration for Claude Desktop
- **[MarkItDown Sample Plugin](./packages/markitdown-sample-plugin/)** - Example 3rd-party plugin

### Testing the Desktop App

- Run in development mode: `npm run tauri:dev`
- Test conversions with various file types
- Check console for errors in both browser DevTools and terminal output

## Trademarks

This project may contain trademarks or logos for projects, products, or services. Authorized use of Microsoft
trademarks or logos is subject to and must follow
[Microsoft's Trademark & Brand Guidelines](https://www.microsoft.com/en-us/legal/intellectualproperty/trademarks/usage/general).
Use of Microsoft trademarks or logos in modified versions of this project must not cause confusion or imply Microsoft sponsorship.
Any use of third-party trademarks or logos are subject to those third-party's policies.
