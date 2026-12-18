# shellcheck shell=bash
# P0 rendering spike on a RELEASE build (EXPO_PUBLIC_SHOW_DEV=1): tap latency, highlight styles, scrolling.
adb_ shell pm clear "$APP_ID" >/dev/null
launch
open_preview_settings fresh
wait_node resource-id home-spike 120
tap_id home-spike
wait_node resource-id spike-list 120
sleep 4
shot spike-0-initial
texts_matching '^(first render|[0-9]+ ayat)'

read -r LX1 LY1 LX2 LY2 <<<"$(node_bounds resource-id spike-list)"
log "list bounds $LX1 $LY1 $LX2 $LY2"
W=$((LX2 - LX1)); H=$((LY2 - LY1))
TYPES=(forgot wrong_word skipped vowel tajweed hesitation mutashabih)

# tap_at <fx> <fy> (fractions of the list box, in per-mille)
tap_at() { adb_ shell input tap $((LX1 + W * 10#$1 / 1000)) $((LY1 + H * 10#$2 / 1000)); }

# Round 1: single-word select + mark, spread over the visible text.
i=0
for fy in 080 160 240 320 400 480 560 640 720; do
  for fx in 200 500 800; do
    tap_at "$fx" "$fy"
    sleep 0.6
    tap_id "type-${TYPES[$((i % 7))]}" 3 >/dev/null || true
    sleep 0.6
    i=$((i + 1))
  done
done
# Round 2: spans (two taps) + mark.
for fy in 120 300 500; do
  tap_at 850 "$fy"; sleep 0.6
  tap_at 150 $((10#$fy + 120)); sleep 0.6
  tap_id type-forgot 3 >/dev/null || true; sleep 0.6
done
sleep 1
shot spike-1-marked-tintBadge
log "FlashList stats:"; texts_matching '^(select|mark) n='

tap_text "Tint" 5; sleep 1.5; shot spike-2-tint
tap_text "Underline" 5; sleep 1.5; shot spike-3-underline
tap_text "Tint + badge" 5; sleep 1

# Scrolling, FlashList.
adb_ shell dumpsys gfxinfo "$APP_ID" reset >/dev/null
for _ in 1 2 3 4 5 6 7 8 9 10; do adb_ shell input swipe 540 $((LY2 - 150)) 540 $((LY1 + 150)) 120; sleep 0.4; done
sleep 1.5
shot spike-4-scrolled-flash
log "FlashList scroll:"; texts_matching '^JS fps'
adb_ shell dumpsys gfxinfo "$APP_ID" | grep -E 'Total frames|Janky frames|percentile|Number (Slow|Frozen)' | head -12
tap_text "To end" 5; sleep 3; shot spike-5-end-flash

# Same on FlatList.
tap_text "FlatList" 5; sleep 5
texts_matching '^first render'
adb_ shell dumpsys gfxinfo "$APP_ID" reset >/dev/null
for _ in 1 2 3 4 5 6 7 8 9 10; do adb_ shell input swipe 540 $((LY2 - 150)) 540 $((LY1 + 150)) 120; sleep 0.4; done
sleep 1.5
shot spike-6-scrolled-flat
log "FlatList scroll:"; texts_matching '^JS fps'
adb_ shell dumpsys gfxinfo "$APP_ID" | grep -E 'Total frames|Janky frames|percentile|Number (Slow|Frozen)' | head -12
# Taps on FlatList after scrolling (more mounted rows).
tap_text "Reset" 5; sleep 1
for fy in 150 350 550 750; do
  for fx in 300 700; do
    tap_at "$fx" "$fy"; sleep 0.6; tap_id type-vowel 3 >/dev/null || true; sleep 0.6
  done
done
log "FlatList stats:"; texts_matching '^(select|mark) n='
shot spike-7-flat-marked
