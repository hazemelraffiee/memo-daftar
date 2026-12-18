import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useRef } from 'react';
import { profiles } from '@/db/profiles';
import { Alert } from 'react-native';
import { AppText } from '@/components/AppText';
import { TestDataLabel } from '@/components/TestDataLabel';
import { Button } from '@/components/Button';
import { Loading, Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { usePassages } from '@/passages/PassageProvider';
import { Summary } from '@/passages/Summary';
import { resolveSelection, type HandoverParams } from '@/passages/selection';
import { useProfiles } from '@/profiles/useProfiles';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export default function HandoverScreen() {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const source = usePassages();
  const { current } = useProfiles();
  const params = useLocalSearchParams<Partial<HandoverParams>>();
  const router = useRouter();
  const busy = useRef(false);
  const { t: tm } = useTranslation('marking');
  if (source === 'loading') return <Loading />;
  if (!current || source === null) return <Redirect href="/" />;
  if (source === 'error') return <Notice reason="error" />;
  const range = resolveSelection(source, current.id, params);
  if (!range) return <Notice reason="stale" />;
  const active = source.store.active(current.id)?.state.round;
  const stale = () => {
    Alert.alert(t('notice.title'), t('notice.stale'));
    router.dismissTo('/');
  };
  const start = () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const id = profiles().read().current?.id;
      if (!id || !resolveSelection(source, id, params)) return stale();
      const saved = source.store.active(id)?.state.round;
      if (saved?.id !== active?.id || (saved && saved.quranDataVersion !== source.version)) return stale();
      const round = saved ?? source.store.start(id, range.startAyah, range.endAyah).state.round;
      router.replace({ pathname: '/round/listen', params: { roundId: round.id } });
    } catch {
      busy.current = false;
      Alert.alert(tm('error'));
    }
  };
  return (
    <Screen title={t('handover.preview')}>
      <TestDataLabel weight="semiBold" variant="body" color={colors.primary} />
      <AppText variant="display" weight="bold" style={{ marginVertical: spacing.xl }}>
        {t('handover.title')}
      </AppText>
      <AppText weight="semiBold">{t('rangePicker.for', { name: current.name })}</AppText>
      <Summary index={source.read.index} range={range} />
      <AppText weight="medium" testID="handover-body">
        {t('handover.body')}
      </AppText>
      {active ? <AppText>{t('handover.conflict')}</AppText> : null}
      <Button
        kind="primary"
        testID="handover-start"
        label={active ? t('home.continueRound') : tm('start')}
        onPress={start}
      />
      <Button
        testID="handover-edit"
        label={t('handover.edit')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/range-picker'))}
      />
      <Button testID="handover-home" label={t('home.title')} onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
