import { Switch } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ListRow, type ListRowProps } from './ListRow';

interface Props extends Omit<ListRowProps, 'trailing' | 'onPress'> {
  value: boolean;
  onValueChange: (value: boolean) => void;
}
export function SwitchRow({ value, onValueChange, ...row }: Props) {
  const { colors } = useTheme();
  return (
    <ListRow
      {...row}
      trailing={
        <Switch
          testID={row.testID && `${row.testID}-switch`}
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: colors.textMuted, true: colors.primary }}
          thumbColor={value ? colors.onPrimary : colors.surface}
        />
      }
    />
  );
}
