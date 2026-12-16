import { Redirect, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { usePassages } from '@/passages/PassageProvider';
import { WeakSpots } from '@/passages/WeakSpots';
import { useProfiles } from '@/profiles/useProfiles';

export default function WeakSpotsScreen() {
  const { profileId, version, path } = useLocalSearchParams<{
    profileId?: string;
    version?: string;
    path?: string;
  }>();
  const { current } = useProfiles();
  const source = usePassages();
  if (source === 'loading') return <ActivityIndicator />;
  if (
    !current ||
    current.id !== profileId ||
    !source ||
    source === 'error' ||
    source.version !== version ||
    (path !== undefined && (typeof path !== 'string' || !/^[1-9]\d{0,2}(\.[1-9]\d{0,2}){0,2}$/.test(path)))
  )
    return <Redirect href="/" />;
  const ids = path?.split('.').map(Number) ?? [];
  const map = source.read.weakMap(profileId, ids);
  if (!map) return <Redirect href="/" />;
  return <WeakSpots current={current} source={source} map={map} path={ids} />;
}
