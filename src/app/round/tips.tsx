import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Loading, Notice } from '@/components/Notice';
import { usePassages } from '@/passages/PassageProvider';
import { handoverParams, resolveSelection, type HandoverParams } from '@/passages/selection';
import { useProfiles } from '@/profiles/useProfiles';
import { Notes } from '@/rounds/Comparison';
import { tipsEnabled } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';

export default function Tips() {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const source = usePassages();
  const { current } = useProfiles();
  const params = useLocalSearchParams<Partial<HandoverParams>>();
  const router = useRouter();
  if (source === 'loading') return <Loading />;
  if (!current || source === null) return <Redirect href="/" />;
  if (source === 'error') return <Notice reason="error" />;
  const range = resolveSelection(source, current.id, params);
  if (!range) return <Notice reason="stale" />;
  const destination = {
    pathname: '/round/handover' as const,
    params: handoverParams(current.id, source.version, range),
  };
  const items = source.similar.tips(range.startAyah, range.endAyah);
  if (!items.length || !tipsEnabled()) return <Redirect href={destination} />;
  const proceed = () => router.replace(destination);
  return (
    <SafeAreaView
      edges={['bottom']}
      style={{ flex: 1, paddingHorizontal: spacing.md, gap: spacing.sm, paddingTop: spacing.sm }}
    >
      <Stack.Screen options={{ title: t('tips.title') }} />
      <AppText weight="semiBold" variant="caption" style={{ color: colors.primary }}>
        {t('rangePicker.test')}
      </AppText>
      <FlatList
        data={items}
        keyExtractor={String}
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        contentContainerStyle={{ gap: spacing.md }}
        renderItem={({ item }) => (
          <View style={{ backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.md }}>
            <Notes source={source} ayah={item} closest />
          </View>
        )}
        ListFooterComponent={
          <Button label={t('tips.next')} testID="tips-continue" kind="primary" onPress={proceed} />
        }
      />
      <Button
        testID="tips-skip"
        label={t('tips.skip')}
        style={{ marginBottom: spacing.sm }}
        onPress={proceed}
      />
    </SafeAreaView>
  );
}
