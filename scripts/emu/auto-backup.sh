#!/usr/bin/env bash
# Android 16 Google APIs (rootable), no account or existing AVD data. See docs/TESTING.md.
set -euo pipefail
cd "$(dirname "$0")/../.."
export BACKUP_APK="${1:?Pass the synthetic release APK}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/sdk}"
export EMU_SERIAL=emulator-5554
[[ -f "$BACKUP_APK" ]]
[[ -z "$("$ANDROID_HOME/platform-tools/adb" devices | sed '1d;/^$/d')" ]]
mkdir -p artifacts
export SHOTS
SHOTS=$(mktemp -d "$PWD/artifacts/auto-backup.XXXXXXXX")
export ANDROID_AVD_HOME="$SHOTS/avd"
export AVD="daftar-${SHOTS##*.}"
mkdir "$ANDROID_AVD_HOME"
trap 'rm -rf "$ANDROID_AVD_HOME"' EXIT
echo "Evidence: $SHOTS"
echo no | "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" create avd -n "$AVD" \
  -k 'system-images;android-36;google_apis;x86_64' -d pixel_7
bash scripts/emu/session.sh scripts/emu/steps-backup.sh
