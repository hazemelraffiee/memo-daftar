# shellcheck shell=bash
# Sourced only by auto-backup.sh through session.sh. Never reuse an existing emulator.
[[ -n "$EMU_PID" && "$EMU_SERIAL" == emulator-5554 && "$AVD" == daftar-* ]]
[[ "$(adb_ emu avd name | head -1 | tr -d '\r')" == "$AVD" ]]
[[ "$(adb_ shell getprop ro.kernel.qemu)" == 1 ]]
adb_ root
adb_ wait-for-device
[[ "$(adb_ shell id -u)" == 0 ]]
adb_ shell cmd connectivity airplane-mode enable
adb_ shell svc wifi disable
adb_ shell settings get global airplane_mode_on | grep -Fx 1
adb_ shell settings get global wifi_on | grep -Fx 0
adb_ shell settings put global heads_up_notifications_enabled 0
adb_ shell wm dismiss-keyguard
adb_ shell settings put system font_scale 1.5
adb_ shell wm size 1080x2400
adb_ shell wm density 420

local_transport=com.android.localtransport/.LocalTransport
require_local() {
  adb_ shell bmgr list transports | tee "$SHOTS/transports.txt"
  grep -Fxq "  * $local_transport" "$SHOTS/transports.txt"
}
adb_ shell bmgr transport "$local_transport"
require_local
adb_ shell bmgr enable true
adb_ shell bmgr autorestore false
[[ "$(adb_ shell settings get secure backup_auto_restore)" == 0 ]]
adb_ install -t "$BACKUP_APK"

export PATH="$HOME/.maestro/bin:$ANDROID_HOME/platform-tools:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
flow() {
  maestro test --device "$EMU_SERIAL" --test-output-dir "$SHOTS/$1" "scripts/emu/backup-$1.yaml"
}
dbdir="/data/user/0/$APP_ID/files/SQLite"
check_asset() {
  local digest
  digest=$(node -p "require('./scripts/data/synthetic.json').sha256")
  adb_ shell sha256sum "$dbdir/quran.db" | tee "$SHOTS/$1.sha256"
  grep -q "^$digest " "$SHOTS/$1.sha256"
}
flow seed
adb_ shell input keyevent HOME
pid=$(adb_ shell pidof "$APP_ID")
[[ "$pid" =~ ^[0-9]+$ ]]
adb_ shell kill -9 "$pid"
[[ -z "$(adb_ shell pidof "$APP_ID" || true)" ]]
check_asset original
adb_ shell ls -l "$dbdir"
adb_ pull "$dbdir/user.db" "$SHOTS/user.db"
adb_ pull "$dbdir/user.db-wal" "$SHOTS/user.db-wal"

require_local
adb_ shell bmgr backupnow "$APP_ID" | tee "$SHOTS/backup.txt"
grep -Fxq "Package $APP_ID with result: Success" "$SHOTS/backup.txt"
adb_ pull "/data/user/0/com.android.localtransport/files/1/_full/$APP_ID" "$SHOTS/local.tar"
adb_ shell bmgr list sets | tee "$SHOTS/sets.txt"
grep -Eq '^ +1 : ' "$SHOTS/sets.txt"
adb_ uninstall "$APP_ID"
adb_ install -t "$BACKUP_APK"
adb_ shell test ! -e "$dbdir/user.db"
require_local
adb_ shell bmgr restore 1 "$APP_ID" | tee "$SHOTS/restore.txt"
grep -Fxq 'restoreFinished: 0' "$SHOTS/restore.txt"
adb_ shell ls -l "$dbdir"
[[ "$(adb_ shell ls -A "$dbdir")" == user.db ]]
adb_ pull "$dbdir/user.db" "$SHOTS/restored.db"
python3 scripts/emu/check-backup.py "$SHOTS" "$APP_ID"
flow restored
check_asset regenerated
