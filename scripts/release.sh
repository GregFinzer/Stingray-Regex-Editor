#!/usr/bin/env bash
set -euo pipefail
version=$(python3 -c 'import tomllib; print(tomllib.load(open("Cargo.toml", "rb"))["package"]["version"])')
if [[ -n "${CI_RUN_ID:-}" ]]; then
    run_label="CI test results"
    run_id=$CI_RUN_ID
else
    run_label="Build releases"
    run_id=$GITHUB_RUN_ID
fi
run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$run_id"

previous=$(git describe --tags --abbrev=0 "$GITHUB_SHA^1" 2>/dev/null || true)
range=$GITHUB_SHA
if [[ -n "$previous" ]]; then
    range="$previous..$GITHUB_SHA"
fi
notes=$(mktemp)
trap 'rm -f "$notes"' EXIT
git log --format='- %s' "$range" > "$notes"
printf '\n[%s](%s)\n' "$run_label" "$run_url" >> "$notes"
if git rev-parse --verify --quiet "refs/tags/$version" >/dev/null; then
    test "$(git rev-list -1 "refs/tags/$version")" = "$GITHUB_SHA"
fi

assets=(
    Stingray-Regex-Editor-Linux-{x86_64,arm64}.{AppImage,deb,rpm,pkg.tar.zst}
    Stingray-Regex-Editor-Windows-{x86_64,arm64}{.zip,-Installer.exe}
    Stingray-Regex-Editor-Mac-{x86_64,arm64}.zip
)
(
    cd artifacts
    for asset in "${assets[@]}"; do
        [[ -s "$asset" ]] || { echo "Missing or empty release asset: $asset" >&2; exit 1; }
    done
    sha256sum "${assets[@]}" > SHA256SUMS
)
gh release create "$version" --target "$GITHUB_SHA" --title "$version" --notes-file "$notes" \
    "${assets[@]/#/artifacts/}" artifacts/SHA256SUMS
