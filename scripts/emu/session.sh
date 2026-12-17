#!/usr/bin/env bash
# Boot the emulator headless, optionally install an APK, run a step file, then shut the emulator down.
#
#   AVD=My_Test_AVD METRO_PORT=8081 bash scripts/emu/session.sh <steps.sh> [apk]
# Disposable emulator only. Steps may clear app data. See docs/TESTING.md.
#
# The step file is sourced with scripts/emu/lib.sh loaded (adb_, shot, tap_id, tap_text, launch, ...).
set -euo pipefail
cd "$(dirname "$0")/../.."

STEPS="${1:?usage: session.sh <steps.sh> [apk]}"
APK="${2:-}"
AVD="${AVD:-car-emu-phone}"
# shellcheck source=lib.sh
source scripts/emu/lib.sh

EMU_PID=""
READY=false
cleanup() {
  local rc=$?
  if "$READY" && [ "$rc" -ne 0 ] && "$ADB" devices | grep -q '^emulator-'; then
    log "failed (exit $rc): saving fail.png, fail-ui.xml and fail-logcat.txt in $SHOTS"
    shot fail || true
    ui_dump >"$SHOTS/fail-ui.xml" 2>/dev/null || true
    adb_ logcat -d -t 400 >"$SHOTS/fail-logcat.txt" 2>/dev/null || true
  fi
  if [ -n "$EMU_PID" ] && kill -0 "$EMU_PID" 2>/dev/null; then
    log "shutting down emulator"
    if "$READY"; then adb_ emu kill >/dev/null 2>&1 || true
    else kill "$EMU_PID" 2>/dev/null || true
    fi
    for _ in $(seq 20); do kill -0 "$EMU_PID" 2>/dev/null || break; sleep 1; done
    kill "$EMU_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

if "$ADB" devices | grep -q '^emulator-'; then
  if [[ "${DISPOSABLE_AVD:-}" == 1 ]]; then log "refusing to reuse a running emulator"; exit 1; fi
  log "an emulator is already running; using it"
else
  log "booting $AVD"
  "$ANDROID_HOME/emulator/emulator" -avd "$AVD" -no-window -no-audio -no-boot-anim -no-snapshot-save \
    -gpu swiftshader_indirect >"artifacts/emulator.log" 2>&1 &
  EMU_PID=$!
fi

adb_ wait-for-device
if [[ "${DISPOSABLE_AVD:-}" == 1 ]]; then
  [[ -n "$EMU_PID" && "$(adb_ emu avd name | head -1 | tr -d '\r')" == "$AVD" ]]
  [[ "$("$ADB" devices | sed '1d;/^$/d' | awk '{print $1}')" == "$EMU_SERIAL" ]]
fi
READY=true
for _ in $(seq 180); do
  [ "$(adb_ shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
  sleep 2
done
log "booted: $(adb_ shell getprop ro.build.version.release | tr -d '\r'), locale $(adb_ shell getprop persist.sys.locale | tr -d '\r')"
# The AVD's user data can keep a display override (seen: 1600x2560 with the tablet launcher); go back to the
# configured 1080x2400 so taps and screenshots match the phone layout.
adb_ shell wm size reset || true
adb_ shell wm density reset || true
log "display: $(adb_ shell wm size | tr -d '\r' | tr '\n' ' ')"
adb_ shell settings put global window_animation_scale 0
adb_ shell settings put global transition_animation_scale 0
adb_ shell settings put global animator_duration_scale 0
adb_ shell settings put global hide_error_dialogs 1 || true
adb_ shell input keyevent 82 || true

if [ -n "$APK" ]; then
  log "installing $APK"
  adb_ install -r -t "$APK"
fi

# shellcheck disable=SC1090
source "$STEPS"
log "steps done"
