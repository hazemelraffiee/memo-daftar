import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Section } from '@/components/Section';
import { SwitchRow } from '@/components/SwitchRow';
import { useTheme } from '@/theme/ThemeProvider';
import { MISTAKE_TYPE_IDS } from '@/domain/mistakeTypes';
import { number } from '@/passages/Summary';
import { spacing } from '@/theme/tokens';
import { passageScale, visibleTypes, weakSpotsEnabled } from './passage';
import { setSetting, tipsEnabled, type SettingKey } from './store';

function useSaveSetting() {
  const { t } = useTranslation('settings');
  return function save(key: SettingKey, value: string, update: () => void) {
    try {
      setSetting(key, value);
      update();
    } catch {
      Alert.alert(t('saveError'));
    }
  };
}
export function PassageSize({ onChange }: { onChange?: (scale: number) => void }) {
  const { t } = useTranslation('settings');
  const [scale, setScale] = useState(passageScale);
  const save = useSaveSetting();
  return (
    <View style={styles.size}>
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
            <IconButton
              key={step}
              name={step < 0 ? 'minus' : 'plus'}
              testID={`size-${action}`}
              accessibilityLabel={t(action)}
              disabled={next === scale}
              onPress={() =>
                save('quran_font_scale', String(next), () => {
                  setScale(next);
                  onChange?.(next);
                })
              }
            />
          );
        })}
      </View>
    </View>
  );
}

export function PassagePreferences() {
  const { t } = useTranslation('settings');
  const { t: ts } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  const [tips, setTips] = useState(tipsEnabled);
  const [weak, setWeak] = useState(() => weakSpotsEnabled());
  const save = useSaveSetting();
  const { colors } = useTheme();
  const [visible, setVisible] = useState(visibleTypes);

  return (
    <Section title={t('listening')}>
      <SwitchRow
        title={ts('tips.setting')}
        testID="tips-switch"
        value={tips}
        onValueChange={(v) => save('tips_enabled', String(v), () => setTips(v))}
      />
      <SwitchRow
        title={t('earlier')}
        testID="weak-switch"
        value={weak}
        onValueChange={(v) => save('show_weak_spots_default', String(v), () => setWeak(v))}
      />
      <View style={styles.heading}>
        <AppText weight="semiBold" accessibilityRole="header">
          {t('visible')}
        </AppText>
        <AppText variant="caption" muted>
          {t('visibleHint')}
        </AppText>
      </View>
      {MISTAKE_TYPE_IDS.map((id) => {
        const selected = visible.includes(id);
        return (
          <SwitchRow
            key={id}
            testID={`visible-${id}`}
            leading={<Icon name={`type-${id}`} color={colors.markInk[id]} />}
            title={tm(`mistakeTypes.${id}`)}
            value={selected}
            disabled={selected && visible.length === 1}
            onValueChange={(enabled) => {
              const next = MISTAKE_TYPE_IDS.filter((type) =>
                type === id ? enabled : visible.includes(type),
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
    </Section>
  );
}

const styles = StyleSheet.create({
  size: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  heading: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
});
