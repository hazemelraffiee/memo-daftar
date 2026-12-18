import { resolveSelection, type RangeParams } from '@/passages/selection';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Loading, Notice } from '@/components/Notice';
import { usePassages } from '@/passages/PassageProvider';
import { Picker } from '@/passages/Picker';
import { useProfiles } from '@/profiles/useProfiles';

export default function RangePickerScreen() {
  const { startAyah, endAyah, profileId, version } = useLocalSearchParams<Partial<RangeParams>>();
  const source = usePassages();
  const { current } = useProfiles();
  if (source === 'loading') return <Loading />;
  if (!current || source === null) return <Redirect href="/" />;
  if (source === 'error') return <Notice reason="error" />;
  if (version !== undefined && version !== source.version) return <Notice reason="version" />;
  if (profileId !== undefined && profileId !== current.id) return <Notice reason="stale" />;
  const initial =
    startAyah === undefined && endAyah === undefined
      ? source.read.index.shortcut('page', 1)
      : resolveSelection(source, current.id, {
          profileId: current.id,
          version: source.version,
          startAyah,
          endAyah,
        });
  if (!initial) return <Notice reason="stale" />;
  return (
    <Picker
      key={JSON.stringify([current.id, source.version, startAyah, endAyah])}
      initial={initial}
      profileId={current.id}
      name={current.name}
      source={source}
    />
  );
}
