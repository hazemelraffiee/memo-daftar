import { tipsEnabled } from '@/settings/store';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { TestDataLabel } from '@/components/TestDataLabel';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import type { Shortcut } from '@/domain/ranges';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';
import { opener } from '@/components/focus';
import { NumberWheel, type Choice } from './NumberWheel';
import type { Passages } from './PassageProvider';
import { number, Summary, useRangeLabel } from './Summary';
import { handoverParams, type Selection } from './selection';

const shortcuts: Shortcut[] = ['surah', 'juz', 'hizb', 'quarter', 'page'];

export function Picker({ source, profileId, name }: { source: Passages; profileId: string; name: string }) {
  const { t } = useTranslation('screens');
  const router = useRouter();
  const { colors } = useTheme();
  const { index } = source.read;
  const label = useRangeLabel(index);
  const recent = source.read.recent(profileId);
  const [bounds, setBounds] = useState<Pick<Selection, 'startAyah' | 'endAyah'>>(() =>
    index.shortcut('page', 1),
  );
  const [choice, setChoice] = useState<Choice>();
  const start = index.ayah(bounds.startAyah);
  const end = index.ayah(bounds.endAyah);
  const range = start.gid <= end.gid ? index.free(start, end) : null;

  function endpoint(side: 'start' | 'end') {
    const row = side === 'start' ? start : end;
    const field = side === 'start' ? 'startAyah' : 'endAyah';
    const title = t(`rangePicker.${side}`);
    const lastNumber = (surah: number) => index.ayah(index.shortcut('surah', surah).endAyah).number;
    return (
      <View style={styles.group}>
        <AppText weight="semiBold">{title}</AppText>
        <View style={styles.row}>
          {(['surah', 'ayah'] as const).map((key) => {
            const value = key === 'surah' ? row.surah : row.number;
            const unit = t(`rangePicker.${key}`);
            const text = t('rangePicker.field', { unit, value: number(value) });
            return (
              <Button
                key={key}
                style={styles.field}
                label={text}
                testID={`range-${side}-${key}`}
                accessibilityLabel={t('rangePicker.control', { title, text })}
                onPress={(event) =>
                  setChoice({
                    returnFocus: opener(event),
                    title: t('rangePicker.control', { title, text: unit }),
                    current: value,
                    max: key === 'surah' ? source.last.surah : lastNumber(row.surah),
                    select: (n) => {
                      const address =
                        key === 'surah'
                          ? { surah: n, number: Math.min(row.number, lastNumber(n)) }
                          : { surah: row.surah, number: n };
                      setBounds({ ...bounds, [field]: index.gid(address) });
                    },
                  })
                }
              />
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <Screen title={t('rangePicker.title')}>
      <TestDataLabel weight="semiBold" variant="body" color={colors.primary} />
      <AppText variant="title" weight="bold">
        {t('rangePicker.for', { name })}
      </AppText>
      <View style={styles.row}>
        {shortcuts.map((key) => (
          <Button
            key={key}
            testID={`shortcut-${key}`}
            style={styles.shortcut}
            label={t(`rangePicker.${key}`)}
            onPress={(event) => {
              const division = index.shortcut(key, start[key]);
              setChoice({
                returnFocus: opener(event),
                exact: division.startAyah === start.gid && division.endAyah === end.gid,
                title: t(`rangePicker.${key}`),
                current: start[key],
                max: source.last[key],
                select: (n) => setBounds(index.shortcut(key, n)),
              });
            }}
          />
        ))}
      </View>
      <View style={[styles.panel, { backgroundColor: colors.surfaceAlt }]}>
        {endpoint('start')}
        {endpoint('end')}
      </View>
      {range ? (
        <Summary range={range} index={index} />
      ) : (
        <AppText accessibilityRole="alert">{t('rangePicker.reversed')}</AppText>
      )}
      <Button
        kind="primary"
        testID="range-next"
        label={t('rangePicker.next')}
        disabled={!range}
        onPress={() => {
          if (range)
            router.push({
              pathname:
                tipsEnabled() && source.similar.tips(range.startAyah, range.endAyah).length
                  ? '/round/tips'
                  : '/round/handover',
              params: handoverParams(profileId, source.version, range),
            });
        }}
      />
      {recent.length ? (
        <>
          <AppText variant="title" weight="semiBold">
            {t('rangePicker.recent')}
          </AppText>
          {recent.map((item) => (
            <Button
              key={item.id}
              testID={`recent-${item.id}`}
              label={label(item)}
              selected={start.gid === item.startAyah && end.gid === item.endAyah}
              onPress={() => setBounds(index.range(item.startAyah, item.endAyah))}
            />
          ))}
        </>
      ) : null}
      {choice ? (
        <NumberWheel
          choice={choice}
          close={() => {
            setChoice(undefined);
            requestAnimationFrame(choice.returnFocus);
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  field: { flexGrow: 1, flexBasis: 120 },
  shortcut: { flexGrow: 1, paddingHorizontal: spacing.md },
  group: { gap: spacing.xs },
  panel: { gap: spacing.md, padding: spacing.md, borderRadius: radii.lg },
});
