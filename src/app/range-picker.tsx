import { Redirect } from 'expo-router';
import { Loading, Notice } from '@/components/Notice';
import { usePassages } from '@/passages/PassageProvider';
import { Picker } from '@/passages/Picker';
import { useProfiles } from '@/profiles/useProfiles';

export default function RangePickerScreen() {
  const source = usePassages();
  const { current } = useProfiles();
  if (source === 'loading') return <Loading />;
  if (!current || source === null) return <Redirect href="/" />;
  if (source === 'error') return <Notice reason="error" />;
  return <Picker key={current.id} profileId={current.id} name={current.name} source={source} />;
}
