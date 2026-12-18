import { Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Keyboard, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { TestDataBadge } from '@/components/TestDataBadge';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import type { Shortcut } from '@/domain/ranges';
import { useStartRound } from '@/rounds/useStartRound';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, minTapTarget, radii, spacing } from '@/theme/tokens';
import { opener } from '@/components/focus';
import { NumberWheel, type Choice } from './NumberWheel';
import type { Passages } from './PassageProvider';
import { number, Summary, useRangeLabel } from './Summary';
import type { Selection } from './selection';

const shortcuts: Shortcut[] = ['surah', 'page', 'juz', 'hizb', 'quarter'];
type Bounds = Pick<Selection, 'startAyah' | 'endAyah'>;
type Props = { source: Passages; profileId: string; name: string; initial: Selection };

export function Picker({ source, profileId, name, initial }: Props) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const { index } = source.read;
  const label = useRangeLabel(index);
  const [recent] = useState(() => source.read.recent(profileId));
  const [bounds, setBounds] = useState<Bounds>(initial);
  const [choice, setChoice] = useState<Choice>();
  const [unit, setUnit] = useState<Shortcut>('surah');
  const [query, setQuery] = useState('');
  // Keep the panel in place while the wheels change its endpoints. Zero anchors it in the header.
  const [anchor, setAnchor] = useState<number>();
  const advanced = anchor !== undefined;
  const { active, reason, start: startRound } = useStartRound(source, profileId);
  if (reason) return <Notice reason={reason} />;
  const start = index.ayah(bounds.startAyah);
  const end = index.ayah(bounds.endAyah);
  const range = start.gid <= end.gid ? index.free(start, end) : null;
  const lastNumber = (surah: number) => index.ayah(index.shortcut('surah', surah).endAyah).number;
  const matches = (item: Bounds) => item.startAyah === start.gid && item.endAyah === end.gid;

  function select(item: Bounds) {
    Keyboard.dismiss();
    setBounds(item);
    setAnchor(undefined);
  }

  function endpoint(side: 'start' | 'end') {
    const row = side === 'start' ? start : end;
    const field = side === 'start' ? 'startAyah' : 'endAyah';
    const title = t(`rangePicker.${side}`);
    const max = lastNumber(row.surah);
    const change = (n: number, surah = row.surah) =>
      setBounds({ ...bounds, [field]: index.gid({ surah, number: n }) });
    function value(key: 'surah' | 'ayah') {
      const current = key === 'surah' ? row.surah : row.number;
      const unitName = t(`rangePicker.${key}`);
      const text = t('rangePicker.field', { unit: unitName, value: number(current) });
      return (
        <Button
          testID={`range-${side}-${key}`}
          style={styles.value}
          label={key === 'surah' ? text : number(current)}
          accessibilityLabel={t('rangePicker.control', { title, text })}
          onPress={(event) =>
            setChoice({
              returnFocus: opener(event),
              title: t('rangePicker.control', { title, text: unitName }),
              current,
              max: key === 'surah' ? source.last.surah : max,
              select: (n) => (key === 'surah' ? change(Math.min(row.number, lastNumber(n)), n) : change(n)),
            })
          }
        />
      );
    }
    function step(delta: -1 | 1) {
      const dec = delta === -1;
      const next = row.number + delta;
      const crosses =
        start.surah === end.surah && (side === 'start' ? next > end.number : next < start.number);
      return (
        <IconButton
          name={dec ? 'minus' : 'plus'}
          testID={`range-${side}-ayah-${dec ? 'dec' : 'inc'}`}
          accessibilityLabel={t(dec ? 'rangePicker.decrease' : 'rangePicker.increase', { title })}
          disabled={next < 1 || next > max || crosses}
          onPress={() => change(next)}
        />
      );
    }
    return (
      <View style={[styles.endpoint, { flexBasis: Math.max(148, 100 + 42 * fontScale) }]}>
        <AppText muted variant="caption">
          {title}
        </AppText>
        {advanced ? value('surah') : null}
        <View style={styles.stepper}>
          {step(-1)}
          {value('ayah')}
          {step(1)}
        </View>
      </View>
    );
  }
  const digits = query.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  const values = Array.from({ length: source.last[unit] }, (_, i) => i + 1).filter((n) =>
    String(n).startsWith(digits),
  );
  const inline = unit === 'surah' && start.surah === end.surah && values.includes(start.surah);
  const panelRow = anchor ?? (inline ? start.surah : 0);
  const disclosure = (
    <Button
      kind="text"
      testID="range-advanced"
      accessibilityState={{ expanded: advanced }}
      label={t('rangePicker.advanced')}
      onPress={() => {
        setAnchor(advanced ? undefined : panelRow);
      }}
    />
  );
  const panel = (
    <View style={[styles.panel, { backgroundColor: colors.surfaceAlt }]}>
      <View style={styles.row}>
        {endpoint('start')}
        {endpoint('end')}
      </View>
      <Button
        kind="text"
        testID="range-whole"
        label={t('rangePicker.whole')}
        onPress={() => select(index.shortcut('surah', start.surah))}
      />
      {disclosure}
    </View>
  );
  const columns =
    unit === 'surah' ? 1 : Math.max(1, Math.min(5, Math.floor((width - 24) / (64 * fontScale + 8))));
  const rows = Array.from({ length: Math.ceil(values.length / columns) }, (_, i) =>
    values.slice(i * columns, (i + 1) * columns),
  );
  const field = (n: number) => t('rangePicker.field', { unit: t(`rangePicker.${unit}`), value: number(n) });
  const search = t('rangePicker.search', { unit: t(`rangePicker.${unit}`) });
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: t('rangePicker.title') }} />
      <FlatList
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            {!choice && <TestDataBadge />}
            <AppText weight="semiBold">{t('rangePicker.for', { name })}</AppText>
            {recent.length ? (
              <View style={[styles.group, { backgroundColor: colors.surface }]}>
                <AppText style={styles.heading} accessibilityRole="header" weight="semiBold">
                  {t('rangePicker.recent')}
                </AppText>
                {recent.map((item) => (
                  <ListRow
                    key={item.id}
                    testID={`recent-${item.id}`}
                    title={label(item)}
                    divider
                    trailing={matches(item) ? <Icon name="check" /> : 'chevron'}
                    selected={matches(item)}
                    onPress={() => {
                      select(item);
                      setUnit('surah');
                      setQuery('');
                    }}
                  />
                ))}
              </View>
            ) : null}
            <View style={styles.row}>
              {shortcuts.map((key) => (
                <Chip
                  key={key}
                  testID={`shortcut-${key}`}
                  label={t(`rangePicker.${key}`)}
                  selected={key === unit}
                  onPress={() => {
                    setUnit(key);
                    setQuery('');
                    setAnchor(undefined);
                  }}
                />
              ))}
            </View>
            {unit === 'surah' || unit === 'page' ? (
              <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="search" color={colors.textMuted} />
                <TextInput
                  testID="unit-search"
                  keyboardType="number-pad"
                  accessibilityLabel={search}
                  placeholder={search}
                  placeholderTextColor={colors.textMuted}
                  value={query}
                  onChangeText={(text) => {
                    setQuery(text);
                    setAnchor(undefined);
                  }}
                  style={{ flex: 1, minHeight: minTapTarget, fontFamily: fonts.ui, color: colors.text }}
                />
              </View>
            ) : null}
            {panelRow === 0 ? (advanced ? panel : disclosure) : null}
          </View>
        }
        data={rows}
        keyExtractor={(row) => unit + row[0]}
        renderItem={({ item }) => {
          if (unit === 'surah') {
            const n = item[0]!;
            const selected = start.surah === n && end.surah === n;
            return (
              <View style={{ backgroundColor: selected ? colors.surfaceAlt : colors.surface }}>
                <ListRow
                  title={field(n)}
                  subtitle={t('rangePicker.ayahs', { value: number(lastNumber(n)) })}
                  selected={selected}
                  expanded={panelRow === n}
                  trailing={selected ? <Icon name="check" /> : 'chevron'}
                  divider
                  testID={`unit-surah-${n}`}
                  onPress={() => select(index.shortcut('surah', n))}
                />
                {panelRow === n ? panel : null}
              </View>
            );
          }
          return (
            <View style={styles.tiles}>
              {item.map((n) => {
                const division = index.shortcut(unit, n);
                return (
                  <Button
                    key={n}
                    style={[styles.tile, { maxWidth: `${100 / columns}%` }]}
                    testID={`unit-${unit}-${n}`}
                    label={number(n)}
                    accessibilityLabel={field(n)}
                    selected={matches(division)}
                    onPress={() => select(division)}
                  />
                );
              })}
            </View>
          );
        }}
      />
      <View style={[styles.footer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {active ? (
          <View style={styles.panel}>
            <AppText weight="semiBold">{t('rangePicker.conflict')}</AppText>
            <Button
              kind="primary"
              icon="play"
              testID="picker-continue"
              label={t('rangePicker.continue')}
              onPress={() => startRound(null)}
            />
          </View>
        ) : null}
        <View style={styles.row}>
          <View style={{ flexGrow: 1, flexBasis: 180 }}>
            {range ? (
              <Summary range={range} index={index} />
            ) : (
              <AppText accessibilityRole="alert">{t('rangePicker.reversed')}</AppText>
            )}
          </View>
          {!active ? (
            <Button
              kind="primary"
              icon="play"
              testID="range-next"
              label={t('rangePicker.next')}
              disabled={!range}
              onPress={() => startRound(range)}
            />
          ) : null}
        </View>
      </View>
      {choice ? (
        <NumberWheel
          choice={choice}
          close={() => {
            setChoice(undefined);
            requestAnimationFrame(choice.returnFocus);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md },
  header: { gap: spacing.sm, paddingBottom: spacing.sm },
  group: { borderRadius: radii.lg },
  heading: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  value: { flexGrow: 1, flexShrink: 1, paddingHorizontal: spacing.xs },
  endpoint: { flexGrow: 1, gap: spacing.xs },
  panel: { padding: spacing.sm, borderRadius: radii.md, gap: spacing.xs },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  tiles: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  tile: { flex: 1, paddingHorizontal: spacing.xs },
  footer: { borderTopWidth: 1, padding: spacing.sm },
});
