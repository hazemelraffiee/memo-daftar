import { Redirect, useLocalSearchParams } from 'expo-router';
import { Loading, Notice } from '@/components/Notice';
import { History } from '@/passages/History';
import { usePassages } from '@/passages/PassageProvider';
import { useProfiles } from '@/profiles/useProfiles';

export default function PassageScreen() {
  const { passageId } = useLocalSearchParams<{ passageId?: string }>();
  const { current } = useProfiles();
  const source = usePassages();
  if (source === 'loading') return <Loading />;
  if (!current || source === null) return <Redirect href="/" />;
  if (source === 'error') return <Notice reason="error" />;
  if (typeof passageId !== 'string') return <Notice reason="stale" />;
  const passage = source.read.passageFor(current.id, passageId);
  if (!passage) return <Notice reason="missing" />;
  return <History key={passageId} source={source} passage={passage} name={current.name} />;
}
