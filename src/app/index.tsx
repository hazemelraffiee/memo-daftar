import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { ListRow } from '@/components/ListRow';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { TestDataBadge } from '@/components/TestDataBadge';
import { usePassages } from '@/passages/PassageProvider';
import { HomeReciter } from '@/profiles/HomeReciter';
import { useProfiles } from '@/profiles/useProfiles';
import { RoundEntry, RecentPassages } from '@/rounds/HomeRounds';

export default function Home() {
  const { t } = useTranslation('screens');
  const { t: tc } = useTranslation();
  const router = useRouter();
  const { current, active, archived, apply } = useProfiles();
  const source = usePassages();
  if (!current) return <Redirect href="/onboarding" />;
  return (
    <Screen
      title={tc('appName')}
      headerRight={() => (
        <IconButton
          name="settings"
          accessibilityLabel={t('home.settings')}
          testID="home-settings"
          onPress={() => router.push('/settings')}
        />
      )}
    >
      <HomeReciter
        current={current}
        active={active}
        archived={archived}
        onSelect={(id) => apply((store) => store.select(id))}
      />
      <TestDataBadge />
      {source === 'error' ? (
        <AppText accessibilityRole="alert" testID="home-data-error">
          {t('home.dataError')}
        </AppText>
      ) : null}
      {source && typeof source === 'object' ? (
        <>
          <RoundEntry
            rounds={current.rounds}
            source={source}
            profileId={current.id}
            onDeleted={() => apply((store) => store.read())}
          />
          <RecentPassages key={current.id} source={source} profileId={current.id} />
          <Section>
            <ListRow
              leading="grid"
              title={t('home.weakSpots')}
              trailing="chevron"
              testID="home-weak"
              onPress={() =>
                router.push({
                  pathname: '/weak-spots',
                  params: { profileId: current.id, version: source.version },
                })
              }
            />
          </Section>
        </>
      ) : null}
    </Screen>
  );
}
