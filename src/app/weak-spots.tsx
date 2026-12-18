import { Redirect, useLocalSearchParams } from 'expo-router';
import { Loading, Notice } from '@/components/Notice';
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
  if (source === 'loading') return <Loading />;
  if (!current || source === null) return <Redirect href="/" />;
  if (source === 'error') return <Notice reason="error" />;
  if (current.id !== profileId) return <Notice reason="profile" />;
  if (source.version !== version) return <Notice reason="version" />;
  if (path !== undefined && (typeof path !== 'string' || !/^[1-9]\d{0,2}(\.[1-9]\d{0,2}){0,2}$/.test(path)))
    return <Notice reason="stale" />;
  const ids = path?.split('.').map(Number) ?? [];
  const map = source.read.weakMap(profileId, ids);
  if (!map) return <Notice reason="stale" />;
  return <WeakSpots current={current} source={source} map={map} path={ids} />;
}
