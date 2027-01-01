# Stingray Regex Editor

## Description

<img src="docs/Images/Logo.png" width="108" align="left" alt="Blue stingray carrying a red R">

Build and test regular expressions in ten languages. Inspect highlighted captures, trace failed matches and compare engines. Preview substitutions and extractions, then save the pattern, input and templates in a local JSON project.

<br clear="left">

## Screenshot

![Date matches in dark mode](docs/Images/Dark-Mode.png)

## Top Features

- [Test expressions with live highlighting and resizable panes](docs/User/Main-Page.md)
- [Preview substitutions](docs/User/Substitution.md) and [extract captures](docs/User/Extraction.md)
- [Replay failed matches](docs/User/Debugger.md)
- [Explore a pattern visually](docs/User/Visualizer.md) and [export railroad diagrams](docs/User/Railroad-Diagram.md)
- [Convert expressions and compare results](docs/User/Regex-Converter.md)
- [Look up syntax and assertions](docs/User/Regular-Expression-Quick-Reference.md)
- [Choose from ten regex languages](docs/User/Languages.md)
- [Inspect and edit pattern tokens](docs/User/Regex-Analyzer.md)
- [Build expressions and substitutions](docs/User/Design-Mode.md)
- [Organize saved and recent patterns](docs/User/Expression-Library.md)
- [Explore five JSON example projects](docs/User/File-Menu.md)
- [Compare evaluation times](docs/User/Timing-Test.md)
- [Generate starter code](docs/User/View-Code.md)
- [Choose Blue, Dark or Silver](docs/User/Themes.md)

## Tutorials

- [Regular Expression Tutorial](docs/User/Regular-Expression-Tutorial.md)
- [Language Difference Tutorial](docs/User/Language-Difference-Tutorial.md)

**[Full Documentation](https://gregfinzer.github.io/Stingray-Regex-Editor/)**

## System Requirements

Install the [.NET 10 Runtime](https://dotnet.microsoft.com/download/dotnet/10.0) for the default .NET engine. Python requires [Python 3](https://www.python.org/downloads/), and Java requires a [JDK 17 or newer](https://adoptium.net/). Make these tools available on PATH. Official builds embed Go.

The project does not publish tested minimum OS, disk or RAM requirements. The following are planning estimates for x86-64 and ARM64. Allow extra space for dependencies, logs and the WebView cache.

- **Windows** — Windows 10 or 11, 50 MB free disk and 512 MB available RAM. Windows 11 includes [WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution). Most Windows 10 systems have it. Install the [Evergreen Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) if missing.
- **Mac** — macOS 12 or newer with built-in WebKit, 50 MB free disk and 512 MB available RAM.
- **Linux** — Ubuntu 24.04 or a compatible desktop distribution, 50 MB free disk and 512 MB available RAM. Native packages declare their dependencies. For the AppImage, install GTK 3, WebKitGTK 4.1 and FUSE. On Ubuntu 24.04 run `sudo apt install libgtk-3-0t64 libwebkit2gtk-4.1-0 libfuse2t64`.

## Installation

Choose the package for your OS and processor from [GitHub Releases](https://github.com/GregFinzer/Stingray-Regex-Editor/releases). If no release is available, download the corresponding artifact from a successful [Build releases run](https://github.com/GregFinzer/Stingray-Regex-Editor/actions/workflows/build-releases.yml) and extract the outer archive, or [build from source](docs/Developer/Getting-Started.md).

- **Windows** — Run the `-Installer.exe` for x86_64 (Intel or AMD) or arm64 (Windows on Arm), then open Stingray Regex Editor from the Start menu. To run without installing, extract the matching ZIP and double-click `Stingray Regex Editor.exe`.
- **Windows PortableApps (when manually published)** — Run the matching `.paf.exe` installer and select a portable folder or your PortableApps.com Platform directory. Launch using `StingrayRegexEditorPortable.exe`. The host still needs WebView2. Settings, logs and WebView data stay in the portable `Data` directory.
- **Mac** — Extract the Mac ZIP, move `Stingray Regex Editor.app` into Applications and open it. Choose arm64 for Apple silicon or x86_64 for Intel. The packaging script uses ad hoc signing, so macOS may block the first launch.

### Linux

Run the command for your distribution in the download folder. Replace `x86_64` with `arm64` on ARM64 systems.

| Distribution | Install command |
| --- | --- |
| Debian or Ubuntu | `sudo apt install ./Stingray-Regex-Editor-Linux-x86_64.deb` |
| Fedora | `sudo dnf install ./Stingray-Regex-Editor-Linux-x86_64.rpm` |
| Arch Linux | `sudo pacman -U ./Stingray-Regex-Editor-Linux-x86_64.pkg.tar.zst` |

After installation, open **Stingray Regex Editor** from the applications menu or run `stingray-regex-editor`.

To run the AppImage without installing a package, use these commands.

```bash
chmod +x Stingray-Regex-Editor-Linux-x86_64.AppImage
./Stingray-Regex-Editor-Linux-x86_64.AppImage
```

For a manually built Flatpak, configure Flathub for the GNOME runtime, then run `flatpak install --user ./Stingray-Regex-Editor-Linux-x86_64.flatpak`. Launch it with `flatpak run io.github.GregFinzer.StingrayRegexEditor`.

Flatpak and PortableApps.com are optional manual packages; they are not built by the release pipeline. See [Manual Packaging](docs/Developer/Manual-Packaging.md) for instructions.

## AI Notice

This is a vibe coded application in Rust.  These checks must pass before any pull request is merged.
* cargo fmt is used to format the code according to Rust standards.
* All unit tests must pass.
* Minimum test coverage is 90%.
* cargo clippy is used to ensure code quality.  It must pass before a PR is merged.
* CodeQL is used as a security audit.
* cargo audit is used as a security audit for dependencies.
* Gitleaks is used to ensure no secrets are checked in.

Dependabot is configured to run daily on the repository and weekly on GitHub actions dependencies.

## View Log Files

Choose **Help → View Log Files**. Each regex-YYYYMMDD.log records operations in UTC. On startup and on the first event each UTC day the editor removes its logs older than four days. Pattern and sample contents are excluded from activity messages.

- **Windows** — `%LOCALAPPDATA%\StingrayRegexEditor\Logs`
- **Mac** — `~/Library/Application Support/StingrayRegexEditor/Logs`
- **Linux** — `$XDG_DATA_HOME/StingrayRegexEditor/Logs`, normally `~/.local/share/StingrayRegexEditor/Logs`
- **Flatpak** — `~/.var/app/io.github.GregFinzer.StingrayRegexEditor/data/StingrayRegexEditor/Logs`
- **PortableApps** — `Data/Logs` under the portable app folder.

## Settings Files

The editor saves the shared Expression Library in `library.json` beside `settings.json` whenever you change it. On first use, it imports a customized library from the previous session. Opening a project or example leaves the shared library unchanged.

On exit the editor saves the theme in settings.json. The neighboring session.json contains the project, including input text, both templates, recent expressions and display settings such as pane sizes in plain text. Avoid sensitive samples on shared machines.

~~~json
{"theme":"Blue"}
~~~

- **Windows** — `%APPDATA%\StingrayRegexEditor\settings.json`
- **Mac** — `~/Library/Application Support/StingrayRegexEditor/settings.json`
- **Linux** — `$XDG_CONFIG_HOME/StingrayRegexEditor/settings.json`, normally `~/.config/StingrayRegexEditor/settings.json`
- **Flatpak** — `~/.var/app/io.github.GregFinzer.StingrayRegexEditor/config/StingrayRegexEditor/settings.json`
- **PortableApps** — `Data/settings.json`

## Development

- [Architecture](docs/Developer/Architecture.md)
- [Environment Setup](docs/Developer/Environment-Setup.md)
- [Getting Started](docs/Developer/Getting-Started.md)
- [GitHub Actions Workflows](docs/Developer/GitHub-Actions-Workflows.md)
- [Manual Packaging](docs/Developer/Manual-Packaging.md)
- [License](https://github.com/GregFinzer/Stingray-Regex-Editor/blob/main/LICENSE)
- **[Full Documentation](https://gregfinzer.github.io/Stingray-Regex-Editor/)**
