# shellcheck shell=bash
# Helpers for driving the Android emulator with adb. Sourced by scripts/emu/session.sh and step files.
# See docs/TESTING.md for emulator assumptions and overrides.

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

# Windows that cover the app and hide it from uiautomator (it dumps only the top window), cleared with one dump:
# - "isn't responding" dialogs for system processes (the software-GPU emulator is that slow): tap "Wait";
# - the dev client's onboarding sheet: tap "Continue";
# - the dev menu sheet the dev client opens on first launch: tap the scrim above it (not Back: if the sheet is
#   already closing, Back leaves the app; a tap there lands on the app's header and does nothing);
# - the launcher in front (the app closed or crashed): call reopen_app if the step file defines it.
dismiss_overlays() {
  local act
  act="$(ui_dump | python3 -c '
import re, sys
xml = sys.stdin.read()
def center(attr, value):
    for node in re.findall(r"<node [^>]*>", xml):
        a = re.search(attr + r"=\"([^\"]*)\"", node)
        if a and a.group(1) == value:
            x1, y1, x2, y2 = map(int, re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"", node).groups())
            return f"{(x1 + x2) // 2} {(y1 + y2) // 2}"
wait = center("resource-id", "android:id/aerr_wait")
cont = center("text", "Continue")
if wait: print("anr", wait)
elif cont: print("continue", cont)
elif re.search(r"text=\"Runtime version: ", xml) and center("text", "Go home"): print("devmenu")
elif "package=\"com.google.android.apps.nexuslauncher\"" in xml and "package=\"io.github" not in xml: print("launcher")
')"
  # shellcheck disable=SC2086
  case "$act" in
    anr\ *) adb_ shell input tap ${act#anr } && log "dismissed an ANR dialog" ;;
    continue\ *) adb_ shell input tap ${act#continue } && log "tapped Continue (dev client onboarding)" ;;
    devmenu) adb_ shell input tap 540 150 && log "closed the dev menu" ;;
    launcher)
      log "the launcher is in front"
      if declare -F reopen_app >/dev/null; then reopen_app && log "reopened the app"; fi
      ;;
  esac
  [ -z "$act" ] || sleep 3
  return 0
}

# wait_node <attr> <value> [tries]
wait_node() {
  local i tries="${3:-30}"
  for i in $(seq "$tries"); do
    [ -n "$(node_center "$1" "$2")" ] && return 0
    dismiss_overlays
    # A screenshot every 40 tries, so a timeout shows how the screen got stuck.
    [ $((i % 40)) -ne 0 ] || shot "wait-$2-$i"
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

# Open Settings on a fresh install or after a restart. The preview lives below the preferences.
open_preview_settings() {
  if [ "$1" = fresh ]; then
    wait_node resource-id profile-name 120
    tap_id profile-name
    adb_ shell input text Noor
    adb_ shell input keyevent 66
  fi
  tap_id home-settings
  wait_node resource-id settings-lang-en
  adb_ shell input swipe 500 1450 500 250 150
}
