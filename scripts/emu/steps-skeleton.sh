# shellcheck shell=bash
# P0 skeleton check: open the dev client against Metro, screenshot Home/Settings/About in English and Arabic.
# Needs METRO_PORT (from `cw-job serve --name memo-daftar-metro`) and a debug dev-client APK installed.
: "${METRO_PORT:?set METRO_PORT to the Metro port}"

adb_ reverse tcp:8081 "tcp:$METRO_PORT"
adb_ shell pm clear "$APP_ID" >/dev/null
# Start in the device locale (en-US on this AVD).
adb_ shell am start -a android.intent.action.VIEW \
  -d "memodaftar://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081" "$APP_ID" >/dev/null

# The first bundle on a cold Metro can take minutes on this box.
wait_node resource-id home-new-round 400
sleep 3
# Dismiss the dev-menu onboarding sheet if the dev client shows it.
if [ -n "$(node_center text Continue)" ]; then tap_text Continue 1; sleep 2; fi
shot en-home
tap_id home-settings
wait_node resource-id settings-about 30
sleep 1
shot en-settings
tap_id settings-about
sleep 2
shot en-about
adb_ shell input keyevent 4
sleep 1

# Switch to Arabic → confirm → app reloads in RTL.
tap_id settings-lang-ar
tap_id android:id/button1
wait_node resource-id home-new-round 400
sleep 3
shot ar-home
tap_id home-settings
wait_node resource-id settings-about 30
sleep 1
shot ar-settings
tap_id settings-about
sleep 2
shot ar-about
adb_ shell input keyevent 4
sleep 1

# Dark theme in Arabic, then back to English (checks the reverse direction switch).
tap_node text "داكن" 5 && sleep 1 && shot ar-settings-dark || true
tap_id settings-lang-en
tap_id android:id/button1
wait_node resource-id home-new-round 400
sleep 3
shot en-home-dark-after-switch
