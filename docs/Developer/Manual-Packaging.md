# Manual Packaging

## Windows PortableApps

Install the official PortableApps.com Launcher and Installer under %LOCALAPPDATA%/StingrayPackagingTools. Run PowerShell 7 on Windows with the MSVC build environment and execute the following from the repository root.

~~~powershell
./packaging/build-portableapps.ps1 -Architecture x86_64
~~~

Use arm64 for Windows on Arm. Test the resulting installer in artifacts/manual with the portable launcher. Verify that the theme, session and logs stay in Data. The host still supplies WebView2 and the language runtimes.

## Linux Flatpak

Install Flatpak, a JDK with jlink, the Rust and Go toolchains, the .NET 10 SDK and the normal Linux build dependencies. Run the following on the target Linux architecture.

~~~bash
bash packaging/build-flatpak.sh
~~~

The manual build stages the host-built application and .NET and Java runtimes in the bundle. Check compatibility with the GNOME runtime before distribution. Python is provided by the GNOME platform. This format is outside the automated release matrix.
