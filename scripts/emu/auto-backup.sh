#!/usr/bin/env bash
# Android 16 Google APIs (rootable), no account or existing AVD data. See docs/TESTING.md.
set -euo pipefail
cd "$(dirname "$0")/../.."
# Also serialize local disposable sessions when launched by separate callers.
mkdir -p artifacts
exec 9>artifacts/p55-avd.lock
flock -n 9 || { echo "Another P5 device test is active"; exit 1; }
export BACKUP_APK="${1:?Pass the synthetic release APK}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/sdk}"
export EMU_SERIAL=emulator-5554
export DISPOSABLE_AVD=1
[[ -f "$BACKUP_APK" ]]
# Keep the lock in this wrapper. ADB can spawn a server that outlives the session.
[[ -z "$("$ANDROID_HOME/platform-tools/adb" devices 9>&- | sed '1d;/^$/d')" ]]
export SHOTS
SHOTS=$(mktemp -d "$PWD/artifacts/auto-backup.XXXXXXXX")
export ANDROID_AVD_HOME="$SHOTS/avd"
export AVD="daftar-${SHOTS##*.}"
mkdir "$ANDROID_AVD_HOME"
trap 'rm -rf "$ANDROID_AVD_HOME"' EXIT
echo "Evidence: $SHOTS"
echo no | "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" create avd -n "$AVD" \
  -k 'system-images;android-36;google_apis;x86_64' -d pixel_7
bash scripts/emu/session.sh scripts/emu/steps-backup.sh 9>&-
