import { Redirect, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { History } from '@/passages/History';
import { usePassages } from '@/passages/PassageProvider';
import { useProfiles } from '@/profiles/useProfiles';

export default function PassageScreen() {
  const { passageId } = useLocalSearchParams<{ passageId?: string }>();
  const { current } = useProfiles();
  const source = usePassages();
  if (source === 'loading') return <ActivityIndicator />;
  if (!current || !source || source === 'error' || typeof passageId !== 'string')
    return <Redirect href="/" />;
  const passage = source.read.passageFor(current.id, passageId);
  if (!passage) return <Redirect href="/" />;
  return <History key={passageId} source={source} passage={passage} name={current.name} />;
}
