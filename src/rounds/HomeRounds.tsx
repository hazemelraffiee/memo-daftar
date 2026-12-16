import { and, desc, eq } from 'drizzle-orm';
import { Link } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { passage, round } from '@/db/schema';
import { getUserDb } from '@/db/user';
import type { Passages } from '@/passages/PassageProvider';
import { currentLanguage, numberLocale } from '@/i18n';
import { useRangeLabel } from '@/passages/Summary';

type Props = { source: Passages; profileId: string };
export function RoundEntry({ source, profileId }: Props) {
  const { t } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  const active = source.store.active(profileId)?.state.round;
  return (
    <>
      <AppText weight="medium" variant="caption">
        {t('rangePicker.test')}
      </AppText>
      {active ? (
        active.quranDataVersion !== source.version ? (
          <AppText>{tm('blocked')}</AppText>
        ) : (
          <Link href={{ pathname: '/round/listen', params: { roundId: active.id } }} asChild>
            <Button kind="primary" label={t('home.continueRound')} testID="home-continue" />
          </Link>
        )
      ) : (
        <Link href="/range-picker" asChild>
          <Button kind="primary" label={t('home.newRound')} testID="home-new-round" />
        </Link>
      )}
    </>
  );
}
export function SavedRounds({ source, profileId }: Props) {
  const { t } = useTranslation('marking');
  const label = useRangeLabel(source.read.index);
  const [limit, setLimit] = useState(3);
  const rows = getUserDb()
    .select({
      startedAt: round.startedAt,
      id: round.id,
      startAyah: passage.startAyah,
      endAyah: passage.endAyah,
    })
    .from(round)
    .innerJoin(passage, eq(round.passageId, passage.id))
    .where(
      and(
        eq(round.profileId, profileId),
        eq(round.status, 'done'),
        eq(round.quranDataVersion, source.version),
      ),
    )
    .orderBy(desc(round.startedAt), desc(round.id))
    .limit(limit + 1)
    .all();
  if (!rows.length) return null;
  const stamp = new Intl.DateTimeFormat(numberLocale(currentLanguage()), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  return (
    <>
      <AppText variant="title" weight="semiBold">
        {t('saved')}
      </AppText>
      {rows.slice(0, limit).map((row, i) => (
        <Link key={row.id} href={{ pathname: '/round/review', params: { roundId: row.id } }} asChild>
          <Button
            testID={`saved-${i}`}
            label={t('attempt', { range: label(row), value: stamp.format(row.startedAt) })}
          />
        </Link>
      ))}
      {rows.length > limit ? <Button label={t('older')} onPress={() => setLimit(limit + 10)} /> : null}
    </>
  );
}
