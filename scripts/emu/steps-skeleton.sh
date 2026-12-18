# shellcheck shell=bash
# Profile smoke check: open the dev client against Metro, screenshot Home/Settings/About in English and Arabic.
# Needs METRO_PORT (usually 8081) and a debug dev-client APK. Clears app data.
: "${METRO_PORT:?set METRO_PORT to the Metro port}"
# Without Metro the dev client shows its error screen (black on the software GPU) and the wait below times out.
metro_up() { curl -sf -m 10 "http://127.0.0.1:$METRO_PORT/status" | grep -q running; }
for _ in $(seq 60); do metro_up && break; sleep 5; done
metro_up || { log "Metro is not running on $METRO_PORT"; exit 1; }

adb_ reverse tcp:8081 "tcp:$METRO_PORT"
adb_ shell pm clear "$APP_ID" >/dev/null
# No onboarding sheet, no dev menu at launch and no floating tools button (expo-dev-menu launch params).
DEV_MENU_OFF="__expo_disable_onboarding=1&__expo_disable_auto_launch=1&__expo_disable_fab=1"
# Open the dev client on Metro (quoted for the device shell: the URL has &); dismiss_overlays calls this again if
# the app ends up closed.
reopen_app() {
  adb_ shell am start -a android.intent.action.VIEW \
    -d "'memodaftar://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081&$DEV_MENU_OFF'" "$APP_ID" >/dev/null
}
# Start in the device locale (en-US on this AVD).
reopen_app

# The first bundle on a cold Metro can take minutes on this box; wait_node clears the dev client's sheets and system
# ANR dialogs meanwhile (dismiss_overlays in lib.sh).
wait_node resource-id onboarding-create 150
shot en-onboarding
tap_id profile-name
adb_ shell input text Noor
adb_ shell input keyevent 66
wait_node resource-id current-name 30
sleep 2
shot en-home
tap_id home-settings
wait_node resource-id settings-theme-dark
adb_ shell input swipe 500 1450 500 250 150
wait_node resource-id settings-about 30
sleep 1
shot en-settings
tap_id settings-about
sleep 2
shot en-about
adb_ shell input keyevent 4
wait_node resource-id settings-about
adb_ shell input swipe 500 250 500 1450 150
sleep 1

# Switch to Arabic → confirm → app reloads in RTL.
tap_id settings-lang-ar
tap_id android:id/button1
wait_node resource-id current-name 150
sleep 3
shot ar-home
tap_id home-settings
wait_node resource-id settings-theme-dark
adb_ shell input swipe 500 1450 500 250 150
wait_node resource-id settings-about 30
sleep 1
shot ar-settings
tap_id settings-about
sleep 2
shot ar-about
adb_ shell input keyevent 4
wait_node resource-id settings-about
adb_ shell input swipe 500 250 500 1450 150
sleep 1

# Dark theme in Arabic, then back to English (checks the reverse direction switch).
tap_id settings-theme-dark
sleep 1
shot ar-settings-dark
tap_id settings-lang-en
tap_id android:id/button1
wait_node resource-id current-name 150
sleep 3
shot en-home-dark-after-switch
