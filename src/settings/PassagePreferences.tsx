import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { MISTAKE_TYPE_IDS, MISTAKE_TYPES } from '@/domain/mistakeTypes';
import { number } from '@/passages/Summary';
import { spacing } from '@/theme/tokens';
import { passageScale, visibleTypes, weakSpotsEnabled } from './passage';
import { setSetting, tipsEnabled, type SettingKey } from './store';

export function PassagePreferences() {
  const { t } = useTranslation('settings');
  const { t: ts } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  const [tips, setTips] = useState(tipsEnabled);
  const [weak, setWeak] = useState(() => weakSpotsEnabled());
  const [scale, setScale] = useState(passageScale);
  const [visible, setVisible] = useState(visibleTypes);

  function save(key: SettingKey, value: string, update: () => void) {
    try {
      setSetting(key, value);
      update();
    } catch {
      Alert.alert(t('saveError'));
    }
  }

  return (
    <>
      {(
        [
          ['tips', ts('tips.setting'), 'tips_enabled', tips, setTips],
          ['weak', t('earlier'), 'show_weak_spots_default', weak, setWeak],
        ] as const
      ).map(([id, title, key, current, update]) => (
        <View key={id} style={styles.group}>
          <AppText weight="semiBold" accessibilityRole="header">
            {title}
          </AppText>
          <View style={styles.row}>
            {[true, false].map((enabled) => {
              const label = ts(enabled ? 'tips.on' : 'tips.off');
              return (
                <Button
                  key={String(enabled)}
                  testID={`${id}-${enabled ? 'on' : 'off'}`}
                  style={styles.flex}
                  selected={current === enabled}
                  label={label}
                  accessibilityLabel={`${title} · ${label}`}
                  onPress={() => save(key, String(enabled), () => update(enabled))}
                />
              );
            })}
          </View>
        </View>
      ))}
      <AppText weight="semiBold" accessibilityRole="header">
        {t('size')}
      </AppText>
      <View style={styles.row}>
        {([-1, 0, 1] as const).map((step) => {
          if (!step)
            return (
              <AppText key={step} testID="size-value" accessibilityLiveRegion="polite" weight="bold">
                {t('percent', { value: number(Math.round(scale * 100)) })}
              </AppText>
            );
          const next = Math.min(2, Math.max(0.75, scale + step * 0.25));
          const action = step < 0 ? 'smaller' : 'larger';
          return (
            <Button
              key={step}
              style={styles.flex}
              testID={`size-${action}`}
              label={t(action)}
              disabled={next === scale}
              onPress={() => save('quran_font_scale', String(next), () => setScale(next))}
            />
          );
        })}
      </View>
      <AppText variant="title" weight="semiBold" accessibilityRole="header">
        {t('visible')}
      </AppText>
      <AppText muted>{t('visibleHint')}</AppText>
      <View style={styles.grid}>
        {MISTAKE_TYPE_IDS.map((id) => {
          const selected = visible.includes(id);
          const label = tm(`mistakeTypes.${id}`);
          return (
            <Button
              key={id}
              testID={`visible-${id}`}
              style={styles.type}
              label={`${MISTAKE_TYPES[id].glyph}  ${label}`}
              accessibilityLabel={label}
              selected={selected}
              disabled={selected && visible.length === 1}
              onPress={() => {
                const next = MISTAKE_TYPE_IDS.filter((type) =>
                  type === id ? !selected : visible.includes(type),
                );
                if (!next.length) return;
                save(
                  'hidden_types',
                  JSON.stringify(MISTAKE_TYPE_IDS.filter((type) => !next.includes(type))),
                  () => setVisible(next),
                );
              }}
            />
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  group: { gap: spacing.sm },
  flex: { flexBasis: 88, flexGrow: 1, paddingHorizontal: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  type: { flexBasis: '46%', flexGrow: 1, paddingHorizontal: spacing.sm },
});
