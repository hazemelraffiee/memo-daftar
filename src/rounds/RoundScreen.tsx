import { Redirect, Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, BackHandler, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { profiles } from '@/db/profiles';
import { usePassages, type Passages } from '@/passages/PassageProvider';
import { getSetting, setSetting } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing } from '@/theme/tokens';
import { Controls } from './Controls';
import { useListenerClock } from './lifecycle';
import { Passage } from './Passage';
import { Review } from './Review';
import { session, type Session } from './session';

type Status = 'active' | 'done';
export function RoundScreen({ status }: { status: Status }) {
  const source = usePassages();
  const { roundId } = useLocalSearchParams<{ roundId?: string }>();
  if (source === 'loading') return <ActivityIndicator />;
  if (!source || source === 'error' || typeof roundId !== 'string' || !roundId) return <Redirect href="/" />;
  return <Open key={roundId} source={source} id={roundId} status={status} />;
}
function Open({ source, id, status }: { source: Passages; id: string; status: Status }) {
  const [controller] = useState(() => {
    const handle = source.store.load(id);
    const row = handle?.state.round;
    if (
      !handle ||
      !row ||
      row.status !== status ||
      row.profileId !== profiles().read().current?.id ||
      row.quranDataVersion !== source.version
    )
      return;
    return session(handle);
  });
  if (!controller) return <Redirect href="/" />;
  return <Content source={source} controller={controller} active={status === 'active'} />;
}
function Content({ source, controller, active }: { source: Passages; controller: Session; active: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation('marking');
  const { t: ts } = useTranslation('screens');
  const state = useSyncExternalStore(controller.subscribe, controller.read);
  const { round, editing } = state;
  const { historyId } = useLocalSearchParams<{ historyId?: string }>();
  const fromHistory = historyId === round.passageId;
  const params = fromHistory ? { roundId: round.id, historyId } : { roundId: round.id };
  const weakKey = `round_weak_${round.id}` as const;
  const [weak, setWeak] = useState(
    () => !['0', 'false'].includes(getSetting(weakKey) ?? getSetting('show_weak_spots_default') ?? 'true'),
  );
  useListenerClock(controller, active);
  const exit = useCallback(() => {
    if (controller.read().editing) controller.send({ kind: 'review' });
    else if (fromHistory && router.canGoBack()) router.back();
    else router.dismissTo('/');
  }, [controller, router, fromHistory]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        exit();
        return true;
      });
      return () => sub.remove();
    }, [exit]),
  );
  function finish() {
    if (editing) return exit();
    if (controller.read().round.status === 'active' && controller.send({ kind: 'finish' }))
      router.replace({ pathname: '/round/review', params });
  }
  function toggle() {
    try {
      setSetting(weakKey, String(!weak));
      setWeak(!weak);
    } catch {
      Alert.alert(t('error'));
    }
  }
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View
        style={{
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          backgroundColor: colors.surface,
        }}
      >
        <View style={{ flex: 1 }}>
          <AppText weight="bold" variant="title">
            {editing ? t('editing') : ts(active ? 'listen.title' : 'review.title')}
          </AppText>
          <AppText variant="caption" style={{ color: colors.primary }}>
            {ts('rangePicker.test')}
          </AppText>
        </View>
        <Button
          label={editing ? t('close') : ts(fromHistory ? 'passage.back' : 'home.title')}
          testID="round-exit"
          onPress={exit}
        />
      </View>
      {active || editing ? (
        <>
          {active ? (
            <Pressable
              testID="weak-toggle"
              accessibilityRole="switch"
              accessibilityState={{ checked: weak }}
              accessibilityLabel={t('weak')}
              onPress={toggle}
              style={{
                minHeight: minTapTarget,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: spacing.lg,
              }}
            >
              <AppText weight="medium" style={{ flex: 1 }}>
                {t('weak')}
              </AppText>
              {/* The full row is the only switch in the Android accessibility tree. */}
              <View
                pointerEvents="none"
                style={{
                  width: 44,
                  padding: spacing.xs,
                  borderRadius: radii.pill,
                  backgroundColor: weak ? colors.primary : colors.textMuted,
                  alignItems: weak ? 'flex-end' : 'flex-start',
                }}
              >
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: radii.pill,
                    backgroundColor: weak ? colors.onPrimary : colors.background,
                  }}
                />
              </View>
            </Pressable>
          ) : null}
          <Passage
            source={source}
            session={controller}
            start={round.revealedStartAyah}
            end={round.revealedEndAyah}
            weak={active && weak}
            interactive
          />
          <Controls state={state} session={controller} finish={finish} />
        </>
      ) : (
        <Review source={source} session={controller} exit={exit} params={params} />
      )}
    </SafeAreaView>
  );
}
