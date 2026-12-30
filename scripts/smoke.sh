#!/usr/bin/env bash
# Run only inside a private Xvfb session.
set -eu
export XDG_DATA_HOME="$1/data" XDG_CONFIG_HOME="$1/config" XDG_CACHE_HOME="$1/cache"
export GDK_BACKEND=x11 WEBKIT_DISABLE_DMABUF_RENDERER=1
"$2" &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
window=$(timeout 10 xdotool search --sync --onlyvisible --name "Stingray Regex Editor" | head -1)
test -n "$window"
xdotool windowfocus "$window"
sleep 1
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
grep -q 'Evaluate DotNet' "$1"/data/StingrayRegexEditor/Logs/*.log
grep -q 'Main window closed' "$1"/data/StingrayRegexEditor/Logs/*.log
wait "$pid"
trap - EXIT
