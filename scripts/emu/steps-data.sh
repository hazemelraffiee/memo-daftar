# shellcheck shell=bash
# English disposable emulator, developer release with synthetic data enabled.
adb_ shell pm clear "$APP_ID" >/dev/null
for pass in fresh reopen; do
  launch
  open_preview_settings "$pass"
  wait_node resource-id synthetic-counts 20
  counts="$(node_text resource-id synthetic-counts)"
  log "$pass: $counts"
  shot "data-$pass"
  [[ "$counts" == "Synthetic only · 114 surahs · 6,236 ayahs · 77,429 words · 1,349 groups · 565 pairs" ]]
  stop_app
done
source scripts/emu/steps-spike.sh
