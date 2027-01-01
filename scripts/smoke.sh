#!/usr/bin/env bash
# Run only inside a private Xvfb session.
set -eu
export XDG_DATA_HOME="$1/data" XDG_CONFIG_HOME="$1/config" XDG_CACHE_HOME="$1/cache"
export GDK_BACKEND=x11 WEBKIT_DISABLE_DMABUF_RENDERER=1 NO_AT_BRIDGE=1
logs="$1/data/StingrayRegexEditor/Logs"
"$2" &
pid=$!
cleanup() {
  if (( $? != 0 )); then
    echo "Native smoke test failed. Editor log:" >&2
    tail -n 30 "$logs"/*.log >&2 || true
  fi
  kill "$pid" 2>/dev/null || true
}
trap cleanup EXIT

# The window can be visible before the WebView has installed its key handlers.
deadline=$((SECONDS + 45))
while ! grep -q 'Main window opened' "$logs"/*.log 2>/dev/null; do
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "Editor exited before the WebView was ready" >&2
    exit 1
  fi
  if (( SECONDS >= deadline )); then
    echo "Timed out waiting for the WebView to become ready" >&2
    exit 1
  fi
  sleep .1
done
if ! window=$(timeout 5 xdotool search --sync --onlyvisible --limit 1 --name "Stingray Regex Editor"); then
  echo "Could not find the visible editor window" >&2
  exit 1
fi
xdotool windowfocus "$window"
xdotool key F5
sleep .6
xdotool key ctrl+shift+c
sleep .2
xdotool key ctrl+d
sleep .3
xdotool key ctrl+q
for i in {1..40}; do
 if ! kill -0 "$pid" 2>/dev/null; then break; fi
 sleep .1
done
test -f "$1/config/StingrayRegexEditor/session.json"
grep -q 'Evaluate JavaScript' "$logs"/*.log
grep -q 'Main window closed' "$logs"/*.log
wait "$pid"
trap - EXIT

# Run the native window test alone so it owns the GTK event loop.
"$3" --ignored --exact tests::quick_reference_lifecycle --test-threads=1
