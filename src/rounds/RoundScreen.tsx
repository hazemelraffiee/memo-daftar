import type { FlashListRef } from '@shopify/flash-list';
import { Redirect, Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, BackHandler, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import type { Ayah } from '@/domain/ranges';
import { AppBar, headerIcon } from '@/components/AppBar';
import { TestDataBadge } from '@/components/TestDataBadge';
import { Sheet as Menu } from '@/components/Sheet';
import { SwitchRow } from '@/components/SwitchRow';
import { ListRow } from '@/components/ListRow';
import { IconButton } from '@/components/IconButton';
import { focusAfterLayout } from '@/components/focus';
import { number } from '@/passages/Summary';
import { PassageSize } from '@/settings/PassagePreferences';
import { Button } from '@/components/Button';
import { Loading, Notice } from '@/components/Notice';
import { profiles } from '@/db/profiles';
import { usePassages, type Passages } from '@/passages/PassageProvider';
import { weakSpotsEnabled, passageScale, visibleTypes } from '@/settings/passage';
import { setSetting, tipsEnabled } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';
import { useAddress } from './Comparison';
import { SimilarSheet, type Sheet } from './SimilarSheet';
import { StartCards } from './StartCards';
import { MarkPanel } from './MarkPanel';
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
  const [menu, setMenu] = useState(false);
  const [individual, setIndividual] = useState(false);
  const [scale, setScale] = useState(passageScale);
  const [types] = useState(visibleTypes);
  const [reopen, setReopen] = useState(0);
  const list = useRef<FlashListRef<Ayah>>(null);
  const count = useRef<React.ComponentRef<typeof Text>>(null);
  const address = useAddress(source);
  const [passage] = useState(() => source.read.passageFor(round.profileId, round.passageId));
  const [tips] = useState(() =>
    active && passage && tipsEnabled() ? source.similar.tips(passage.startAyah, passage.endAyah) : [],
  );
  const header = useMemo(
    () =>
      listening ? (
        <StartCards
          source={source}
          id={round.id}
          fresh={fresh === '1'}
          tips={tips}
          reopen={reopen}
          scale={scale}
        />
      ) : undefined,
    [source, round.id, fresh, tips, reopen, scale, listening],
  );
  const start = passage?.startAyah ?? round.revealedStartAyah;
  const end = passage?.endAyah ?? round.revealedEndAyah;
  const title = useMemo(
    () => (start === end ? address(start) : ts('listen.range', { start: address(start), end: address(end) })),
    [address, start, end, ts],
  );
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
  const leave = useCallback(() => {
    if (!listening) return exit();
    Alert.alert(t('leaveTitle'), t('leaveBody'), [
      { text: t('leaveStay'), style: 'cancel' },
      { text: t('leaveConfirm'), onPress: exit },
    ]);
  }, [exit, listening, t]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (sheet) dismissSheet();
        else leave();
        return true;
      });
      return () => sub.remove();
    }, [leave, sheet, dismissSheet]),
  );
  function replay(kind: 'undo' | 'redo') {
    close();
    controller.send({ kind });
  }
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
  const marking = listening || editing;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View onTouchStart={sheet ? close : undefined}>
        <AppBar
          title={editing ? t('editing') : listening ? title : ts('review.title')}
          backTestID="round-exit"
          backLabel={
            listening
              ? t('leaveTitle')
              : editing
                ? t('doneEditing')
                : ts(fromHistory ? 'passage.back' : 'home.title')
          }
          onBack={leave}
          subtitle={
            marking ? (
              <AppText
                ref={count}
                testID="listen-count"
                variant="caption"
                muted
                accessibilityLiveRegion="polite"
              >
                {ts(state.marks.length === 1 ? 'listen.one' : 'listen.count', {
                  value: number(state.marks.length),
                })}
              </AppText>
            ) : (
              title
            )
          }
          actions={
            marking ? (
              <>
                <View testID="mark-actions" style={{ flexDirection: 'row' }}>
                  <IconButton
                    name="undo"
                    testID="mark-undo"
                    accessibilityLabel={t('undo')}
                    disabled={!state.cursor}
                    onPress={() => replay('undo')}
                  />
                  <IconButton
                    name="redo"
                    testID="mark-redo"
                    accessibilityLabel={t('redo')}
                    disabled={state.cursor === state.history.length}
                    onPress={() => replay('redo')}
                  />
                </View>
                <IconButton
                  name="more"
                  testID="listen-more"
                  accessibilityLabel={ts('listen.menu')}
                  onPress={() => {
                    close();
                    setMenu(true);
                  }}
                />
              </>
            ) : (
              headerIcon({
                name: 'more',
                testID: 'review-more',
                accessibilityLabel: ts('listen.menu'),
                onPress: () => setMenu(true),
              })
            )
          }
        />
        <View style={{ paddingHorizontal: spacing.md }}>
          <TestDataBadge />
        </View>
      </View>
      {marking ? (
        <>
          <Menu visible={menu} title={ts('listen.menu')} testID="listen-menu" onClose={() => setMenu(false)}>
            <ScrollView style={{ flexShrink: 1 }}>
              {listening && (
                <SwitchRow title={t('weak')} testID="weak-toggle" value={weak} onValueChange={toggle} />
              )}
              {tips.length > 0 && (
                <ListRow
                  title={ts('listen.tips')}
                  testID="listen-tips"
                  onPress={() => {
                    setMenu(false);
                    setReopen((value) => value + 1);
                    list.current?.scrollToOffset({ offset: 0, animated: false });
                  }}
                />
              )}
              <PassageSize onChange={setScale} />
              <SwitchRow
                title={t('words')}
                testID="individual-toggle"
                value={individual}
                onValueChange={setIndividual}
              />
            </ScrollView>
          </Menu>
          <View style={{ flex: 1 }}>
            <View
              importantForAccessibility={sheet ? 'no-hide-descendants' : 'auto'}
              accessibilityElementsHidden={!!sheet}
              style={{ flex: 1 }}
              onTouchStart={sheet ? close : undefined}
            >
              <Passage
                header={header}
                listRef={list}
                individual={individual}
                scale={scale}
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
          {state.selection ? (
            <MarkPanel
              dismiss={close}
              state={state}
              session={controller}
              types={types}
              offer={(markId, word) => {
                const ayah = source.similar.origin(word);
                if (ayah) setSheet({ markId, ayah, returnFocus: () => focusAfterLayout(count) });
              }}
            />
          ) : (
            <View testID="mark-finish-row" style={{ padding: spacing.sm }}>
              <Button
                kind="primary"
                full
                testID="round-finish"
                label={editing ? t('doneEditing') : t('finish')}
                onPress={finish}
              />
            </View>
          )}
        </>
      ) : (
        <Review
          menu={menu}
          closeMenu={() => setMenu(false)}
          source={source}
          session={controller}
          exit={exit}
          params={params}
        />
      )}
    </SafeAreaView>
  );
}
