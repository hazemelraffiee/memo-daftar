import { Redirect } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { usePassages } from '@/passages/PassageProvider';
import { Picker } from '@/passages/Picker';
import { useProfiles } from '@/profiles/useProfiles';

export default function RangePickerScreen() {
  const source = usePassages();
  const { current } = useProfiles();
  if (source === 'loading') return <ActivityIndicator />;
  if (!current || !source || source === 'error') return <Redirect href="/" />;
  return <Picker key={current.id} profileId={current.id} name={current.name} source={source} />;
}
