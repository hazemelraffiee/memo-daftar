import { Redirect, Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, BackHandler, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { TestDataLabel } from '@/components/TestDataLabel';
import { Button } from '@/components/Button';
import { Loading, Notice } from '@/components/Notice';
import { profiles } from '@/db/profiles';
import { usePassages, type Passages } from '@/passages/PassageProvider';
import { weakSpotsEnabled } from '@/settings/passage';
import { setSetting } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing } from '@/theme/tokens';
import { SimilarSheet, type Sheet } from './SimilarSheet';
import { StartCards } from './StartCards';
import { Controls } from './Controls';
import { useListenerClock } from './lifecycle';
import { Passage } from './Passage';
import { Review } from './Review';
import { session, type Session } from './session';

type Status = 'active' | 'done';
export function RoundScreen({ status }: { status: Status }) {
  const source = usePassages();
  const { roundId } = useLocalSearchParams<{ roundId?: string }>();
  if (source === 'loading') return <Loading />;
  if (source === 'error') return <Notice reason="error" />;
  if (source === null || typeof roundId !== 'string' || !roundId) return <Redirect href="/" />;
  return <Open key={roundId} source={source} id={roundId} status={status} />;
}
function Open({ source, id, status }: { source: Passages; id: string; status: Status }) {
  const [result] = useState(() => {
    const handle = source.store.load(id);
    const row = handle?.state.round;
    if (!handle || !row) return { reason: 'missing' } as const;
    if (row.status !== status) return { reason: 'status' } as const;
    if (row.profileId !== profiles().read().current?.id) return { reason: 'profile' } as const;
    if (row.quranDataVersion !== source.version) return { reason: 'version' } as const;
    return { controller: session(handle) };
  });
  if (result.reason === 'status') return <Redirect href="/" />;
  if (result.reason) return <Notice reason={result.reason} />;
  return <Content source={source} controller={result.controller} active={status === 'active'} />;
}
function Content({ source, controller, active }: { source: Passages; controller: Session; active: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation('marking');
  const { t: ts } = useTranslation('screens');
  const state = useSyncExternalStore(controller.subscribe, controller.read);
  const { round, editing } = state;
  const listening = active && !editing;
  const { historyId, fresh } = useLocalSearchParams<{ historyId?: string; fresh?: string }>();
  const fromHistory = historyId === round.passageId;
  const params = fromHistory ? { roundId: round.id, historyId } : { roundId: round.id };
  const weakKey = `round_weak_${round.id}` as const;
  const [weak, setWeak] = useState(() => weakSpotsEnabled(round.id));
  const [sheet, setSheet] = useState<Sheet>();
  const onMarker = useCallback(
    (ayah: number, returnFocus: () => void) => setSheet({ ayah, returnFocus }),
    [],
  );
  const close = () => setSheet(undefined);
  const dismissSheet = useCallback(() => {
    setSheet(undefined);
    if (sheet) requestAnimationFrame(sheet.returnFocus);
  }, [sheet]);
  useListenerClock(controller, active);
  const exit = useCallback(() => {
    setSheet(undefined);
    if (controller.read().editing) controller.send({ kind: 'review' });
    else if (fromHistory && router.canGoBack()) router.back();
    else router.dismissTo('/');
  }, [controller, router, fromHistory]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (sheet) dismissSheet();
        else if (listening) {
          Alert.alert(t('leaveTitle'), t('leaveBody'), [
            { text: t('leaveStay'), style: 'cancel' },
            { text: t('leaveConfirm'), onPress: exit },
          ]);
        } else exit();
        return true;
      });
      return () => sub.remove();
    }, [exit, sheet, dismissSheet, listening, t]),
  );
  function finish() {
    close();
    if (editing) return exit();
    if (controller.read().round.status === 'active' && controller.send({ kind: 'finish' }))
      router.replace({ pathname: '/round/review', params });
  }
  function toggle() {
    close();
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
        onTouchStart={sheet ? close : undefined}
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
          <TestDataLabel weight="regular" color={colors.primary} />
        </View>
        <Button
          label={
            listening ? t('pause') : editing ? t('close') : ts(fromHistory ? 'passage.back' : 'home.title')
          }
          accessibilityHint={listening ? t('pauseHint') : undefined}
          style={listening ? { maxWidth: '50%' } : undefined}
          testID="round-exit"
          onPress={exit}
        />
      </View>
      {active || editing ? (
        <>
          {active ? (
            <Pressable
              onTouchStart={sheet ? close : undefined}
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
          <View style={{ flex: 1 }}>
            <View
              importantForAccessibility={sheet ? 'no-hide-descendants' : 'auto'}
              accessibilityElementsHidden={!!sheet}
              style={{ flex: 1 }}
              onTouchStart={sheet ? close : undefined}
            >
              {listening ? <StartCards source={source} round={round} fresh={fresh === '1'} /> : null}
              <Passage
                source={source}
                session={controller}
                start={round.revealedStartAyah}
                end={round.revealedEndAyah}
                weak={active && weak}
                interactive
                onMarker={onMarker}
              />
            </View>
            {sheet ? (
              <SimilarSheet
                key={sheet.markId ?? sheet.ayah}
                sheet={sheet}
                source={source}
                session={controller}
                close={dismissSheet}
              />
            ) : null}
          </View>
          <Controls
            dismiss={close}
            state={state}
            session={controller}
            finish={finish}
            offer={(markId, word, returnFocus) => {
              const ayah = source.similar.origin(word);
              if (ayah) setSheet({ markId, ayah, returnFocus });
            }}
          />
        </>
      ) : (
        <Review source={source} session={controller} exit={exit} params={params} />
      )}
    </SafeAreaView>
  );
}
