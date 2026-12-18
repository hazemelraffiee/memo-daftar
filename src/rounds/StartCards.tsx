import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import type { Round } from '@/domain/round';
import type { Passages } from '@/passages/PassageProvider';
import { number } from '@/passages/Summary';
import { tipsEnabled } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';
import { Notes } from './Comparison';

// Keep Skip across Pause → Continue without writing a preference.
const skipped = new Set<string>();

export function StartCards({ source, round, fresh }: { source: Passages; round: Round; fresh: boolean }) {
  const { t } = useTranslation('screens');
  const { height } = useWindowDimensions();
  const { colors } = useTheme();
  const [prompt, setPrompt] = useState(fresh);
  const [expanded, setExpanded] = useState(true);
  const [items, setItems] = useState(() => {
    if (!tipsEnabled() || skipped.has(round.id)) return [];
    const passage = source.read.passageFor(round.profileId, round.passageId);
    return passage ? source.similar.tips(passage.startAyah, passage.endAyah) : [];
  });
  if (!prompt && !items.length) return null;
  return (
    <View style={styles.container}>
      <FlatList
        style={{ maxHeight: height * 0.3, flexGrow: 0 }}
        testID={items.length ? 'tips-list' : undefined}
        data={expanded ? items : []}
        keyExtractor={String}
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        ListHeaderComponent={
          <View style={{ gap: spacing.xs }}>
            {prompt ? (
              <View
                testID="listen-handover-card"
                style={[styles.row, { backgroundColor: colors.surfaceAlt }]}
              >
                <AppText style={{ flex: 1 }} weight="medium" testID="handover-body">
                  {t('handover.body')}
                </AppText>
                <IconButton
                  name="close"
                  testID="listen-handover-dismiss"
                  accessibilityLabel={t('tips.close')}
                  onPress={() => setPrompt(false)}
                />
              </View>
            ) : null}
            {items.length ? (
              <View style={[styles.row, { backgroundColor: colors.surface }]}>
                <Button
                  kind="text"
                  style={styles.title}
                  testID="tips-toggle"
                  icon={expanded ? 'minus' : 'plus'}
                  label={t('tips.title', { value: number(items.length) })}
                  accessibilityState={{ expanded }}
                  onPress={() => setExpanded(!expanded)}
                />
                <IconButton
                  name="close"
                  testID="tips-skip"
                  accessibilityLabel={t('tips.skip')}
                  onPress={() => {
                    skipped.add(round.id);
                    setItems([]);
                  }}
                />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ backgroundColor: colors.surface, padding: spacing.md }}>
            <Notes source={source} ayah={item} closest />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { maxHeight: '55%', marginHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
  },
  title: { flex: 1, justifyContent: 'flex-start', paddingHorizontal: spacing.xs },
});
