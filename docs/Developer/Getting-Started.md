# Getting Started

## Technology Highlights

- Rust 2024 with Tao and Wry for native window management.
- HTML, CSS, SVG and JavaScript for the view and view model.
- Rust, C++, C#, Java, Python and Go adapters for matching.
- Cargo tests, LLVM coverage, Xvfb and Playwright for automated checks.

## Packages

- serde and serde_json bind commands and projects.
- regex, regress, pcre2 and stream-pcre-sys implement embedded engines.
- rfd opens native dialogs. tempfile supports atomic saves.
- dirs, chrono and sysinfo provide application paths, timestamps and diagnostic context.

## Project Overview

| Folder | Responsibility |
| --- | --- |
| src | Desktop, logging, failures, persistence and Rust unit tests |
| src/engine | Worker lifecycle and native bindings |
| engines | Language-specific adapters |
| ui | Views, controls and view model |
| examples | Embedded JSON projects |
| assets | App icon |
| scripts | Verification, documentation and release automation |
| packaging | Installers and launchers |
| docs | Material for MkDocs site |

## Platform notes

Follow [Environment Setup](Environment-Setup.md). Windows uses WebView2 and MSVC, Linux uses GTK 3 and WebKitGTK 4.1, and macOS uses system WebKit. Build with Go on PATH to embed its helper. If Go is absent at build time, Go mode tries `go run` at runtime. The C# helper requires the .NET 10 SDK at build time. Match workers need a writable temporary directory. Go also needs permission to run a temporary executable.

## Build, run and check

In VS Code open the repository folder and select Terminal → New Terminal. In RustRover open Cargo.toml as a project and select View → Tool Windows → Terminal. Use these commands in either terminal. For interactive debugging use the Run action above main in either editor.

```bash
cargo fmt --all
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo audit
cargo build --workspace --locked
cargo build --workspace --release --locked
cargo test --workspace --locked
cargo run --locked
```

On Linux run `python3 scripts/coverage.py` for Rust line coverage across unit tests, engine processes and a native session. Install Playwright in a Python virtual environment and set CHROME to the Chrome executable for `python3 scripts/check_ui.py`. The browser tests use simulated window messages and the debug evaluator. Run `node scripts/check_converter.js` for converter checks.

### Regenerate the user guide

Build the debug executable first. From the repository root, run `python3 scripts/user_guide.py` with Playwright and Chrome. Set `CHROME` to the browser executable and `EVAL_EXE` to override the default debug binary. Ensure Python is on PATH for the conversion example. On Windows use UTF-8 mode (`PYTHONUTF8=1`).

The generator rewrites the control guides, theme images and tutorial screenshots. Edit generated descriptions in `scripts/user_guide.py`. Edit the two tutorials, Languages and the quick reference text directly in `docs/User`. Review the generated images and build the site before publishing.

## Packaging

Run `bash packaging/build-releases.sh linux-x86_64` on Linux, `bash packaging/build-releases.sh windows-x86_64` in Windows Git Bash, or `bash packaging/build-releases.sh mac-arm64` on Apple silicon. Replace the architecture with arm64 or x86_64 for the other target. Packages appear in artifacts. Use [Manual Packaging](Manual-Packaging.md) for extra formats.

## Documentation

Install `scripts/docs-requirements.txt` with pip and run `python -m mkdocs build --strict`. The generated site is in target/site.
