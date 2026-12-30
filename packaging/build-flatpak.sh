#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
usage() {
    echo "Usage: bash packaging/build-flatpak.sh [--output-dir DIRECTORY]"
    echo "Run on Linux or Ubuntu under WSL 2 (not Git Bash). Builds the host CPU architecture."
    echo "Default output: artifacts/manual/"
}
out="$PWD/artifacts/manual"
case "${1:-}" in
    -h|--help) usage; exit 0 ;;
    --output-dir)
        [[ $# -eq 2 && -n "$2" ]] || { usage >&2; exit 2; }
        out=$2 ;;
    '') ;;
    *) usage >&2; exit 2 ;;
esac
[[ $(uname -s) == Linux ]] || { usage >&2; exit 2; }
for tool in cargo flatpak dotnet go jlink; do
    command -v "$tool" >/dev/null || { echo "Missing $tool. See docs/Developer/Manual-Packaging.md for setup." >&2; exit 2; }
done
id=io.github.GregFinzer.StingrayRegexEditor
case "$(uname -m)" in
    x86_64) cpu=x86_64 ;;
    aarch64) cpu=arm64 ;;
    *) echo "Unsupported Flatpak architecture" >&2; exit 2 ;;
esac
mkdir -p "$out"
out=$(cd "$out" && pwd -P)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
build="$work/build"
files="$build/files"
mkdir -p "$files/bin" "$files/dotnet/shared/Microsoft.NETCore.App" "$build/var"
if [[ ${SKIP_BUILD:-0} != 1 ]]; then
    cargo build --release --locked
fi
install -Dm755 target/release/stingray-regex-editor "$files/bin/stingray-regex-editor"
install -Dm644 "packaging/flatpak/$id.desktop" "$files/share/applications/$id.desktop"
install -Dm644 "packaging/flatpak/$id.metainfo.xml" "$files/share/metainfo/$id.metainfo.xml"
install -Dm644 LICENSE "$files/share/licenses/$id/LICENSE"
for size in 128 256 512; do
    icon="packaging/flatpak/icon-$size.png"
    if [[ $size == 512 ]]; then icon=assets/Icon.png; fi
    install -Dm644 "$icon" "$files/share/icons/hicolor/${size}x$size/apps/$id.png"
done
root=$(dirname "$(readlink -f "$(command -v dotnet)")")
runtime=$(dotnet --list-runtimes | awk '/^Microsoft.NETCore.App 10[.]/{print $2}' | sort -V | tail -1)
test -n "$runtime"
cp -r "$root"/{dotnet,host,LICENSE.txt,ThirdPartyNotices.txt} "$files/dotnet/"
cp -r "$root/shared/Microsoft.NETCore.App/$runtime" "$files/dotnet/shared/Microsoft.NETCore.App/"
jlink --add-modules jdk.compiler --no-header-files --no-man-pages --output "$files/java"
sed "s/@ARCH@/$(uname -m)/g" packaging/flatpak/metadata > "$build/metadata"
flatpak build-finish --command=stingray-regex-editor --share=ipc --socket=wayland \
    --socket=fallback-x11 --device=dri --env=PATH=/app/bin:/app/dotnet:/app/java/bin:/usr/bin "$build"
flatpak build-export "$work/repo" "$build" stable
filename="Stingray-Regex-Editor-Linux-$cpu.flatpak"
flatpak build-bundle --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo \
    "$work/repo" "$work/$filename" "$id" stable
# Only publish the bundle to the selected Windows or Linux destination after a successful build.
cp "$work/$filename" "$out/$filename"
sha256sum "$out/$filename"
echo "Created $out/$filename"
