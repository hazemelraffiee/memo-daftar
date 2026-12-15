# shellcheck shell=bash
# Helpers for driving the Android emulator with adb. Sourced by scripts/emu/session.sh and step files.
# Run everything inside ONE cw-job with --token cpu=x (see docs/TESTING.md).

ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/sdk}"
ADB="$ANDROID_HOME/platform-tools/adb"
APP_ID="io.github.hazemelraffiee.memodaftar"
SHOTS="${SHOTS:-artifacts/screens}"
mkdir -p "$SHOTS"

log() { printf '[emu %s] %s\n' "$(date +%H:%M:%S)" "$*"; }

adb_() { "$ADB" -s "${EMU_SERIAL:-emulator-5554}" "$@"; }

# screenshot <name> → $SHOTS/<name>.png
shot() {
  adb_ exec-out screencap -p >"$SHOTS/$1.png"
  log "screenshot $SHOTS/$1.png"
}

# Dump the UI hierarchy to stdout (uiautomator).
ui_dump() {
  adb_ shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb_ exec-out cat /sdcard/ui.xml
}

# Center of the first node matching attribute=value (exact), e.g. node_center resource-id home-settings.
node_center() {
  local attr="$1" value="$2"
  ui_dump | python3 -c '
import re, sys
attr, value = sys.argv[1], sys.argv[2]
xml = sys.stdin.read()
for m in re.finditer(r"<node [^>]*>", xml):
    node = m.group(0)
    a = re.search(attr + r"=\"([^\"]*)\"", node)
    if a and a.group(1) == value:
        b = re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"", node)
        x1, y1, x2, y2 = map(int, b.groups())
        print((x1 + x2) // 2, (y1 + y2) // 2)
        break
' "$attr" "$value"
}

# tap_node <attr> <value> [tries] — waits until the node exists, then taps its center.
tap_node() {
  local attr="$1" value="$2" tries="${3:-20}" xy=""
  for _ in $(seq "$tries"); do
    xy="$(node_center "$attr" "$value")"
    [ -n "$xy" ] && break
    sleep 1
  done
  if [ -z "$xy" ]; then
    log "node not found: $attr=$value"
    return 1
  fi
  # shellcheck disable=SC2086
  adb_ shell input tap $xy
  log "tap $attr=$value at $xy"
}

tap_id() { tap_node resource-id "$1" "${2:-20}"; }
tap_text() { tap_node text "$1" "${2:-20}"; }

# The software-GPU emulator is slow enough to raise "isn't responding" dialogs for system processes; they cover the
# app and hide it from uiautomator. Tap "Wait" whenever one shows up.
dismiss_anr() {
  local xy
  xy="$(node_center resource-id android:id/aerr_wait)"
  if [ -n "$xy" ]; then
    # shellcheck disable=SC2086
    adb_ shell input tap $xy
    log "dismissed an ANR dialog"
  fi
}

# wait_node <attr> <value> [tries]
wait_node() {
  local tries="${3:-30}"
  for _ in $(seq "$tries"); do
    [ -n "$(node_center "$1" "$2")" ] && return 0
    dismiss_anr
    sleep 1
  done
  log "timeout waiting for $1=$2"
  return 1
}

launch() { adb_ shell monkey -p "$APP_ID" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; }
stop_app() { adb_ shell am force-stop "$APP_ID"; }

# node_text <attr> <value> — text of the first matching node; texts_matching <regex> — all node texts matching.
node_text() {
  ui_dump | python3 -c '
import html, re, sys
attr, value = sys.argv[1], sys.argv[2]
for m in re.finditer(r"<node [^>]*>", sys.stdin.read()):
    node = m.group(0)
    a = re.search(attr + r"=\"([^\"]*)\"", node)
    if a and a.group(1) == value:
        t = re.search(r" text=\"([^\"]*)\"", node)
        print(html.unescape(t.group(1)) if t else "")
        break
' "$1" "$2"
}
texts_matching() {
  ui_dump | python3 -c '
import html, re, sys
pat = re.compile(sys.argv[1])
for t in re.findall(r" text=\"([^\"]*)\"", sys.stdin.read()):
    t = html.unescape(t)
    if pat.search(t):
        print(t)
' "$1"
}
# node_bounds <attr> <value> → "x1 y1 x2 y2"
node_bounds() {
  ui_dump | python3 -c '
import re, sys
attr, value = sys.argv[1], sys.argv[2]
for m in re.finditer(r"<node [^>]*>", sys.stdin.read()):
    node = m.group(0)
    a = re.search(attr + r"=\"([^\"]*)\"", node)
    if a and a.group(1) == value:
        print(*re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"", node).groups())
        break
' "$1" "$2"
}
