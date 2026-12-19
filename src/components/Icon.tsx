import { I18nManager, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { MistakeTypeId } from '@/domain/mistakeTypes';
import { useTheme } from '@/theme/ThemeProvider';

const types = {
  'type-forgot': <Circle cx={12} cy={12} r={8} />,
  'type-wrong_word': <Path d="M4 4H20V20H4Z" />,
  'type-skipped': <Path d="M12 3L22 20H2Z" />,
  'type-vowel': <Path d="M12 2L22 12L12 22L2 12Z" />,
  'type-tajweed': <Path d="M12 2L15 9L22 9L16.5 14L18.5 21L12 17L5.5 21L7.5 14L2 9H9Z" />,
  'type-hesitation': <Path d="M3 9Q7 5 12 9T21 9M3 15Q7 11 12 15T21 15" />,
  'type-mutashabih': <Path d="M3 8H21L17 4M21 16H3L7 20" />,
} satisfies Record<`type-${MistakeTypeId}`, React.ReactNode>;

const shapes = {
  ...types,
  down: <Path d="M12 4V20M5 13L12 20L19 13" />,
  up: <Path d="M12 20V4M5 11L12 4L19 11" />,
  back: <Path d="M20 12H4M11 5L4 12L11 19" />,
  forward: <Path d="M4 12H20M13 5L20 12L13 19" />,
  chevron: <Path d="M9 5L16 12L9 19" />,
  close: <Path d="M5 5L19 19M5 19L19 5" />,
  more: [5, 12, 19].map((y) => <Circle key={y} cx={12} cy={y} r={1} />),
  settings: (
    <>
      <Path d="M10 2H14L15 5L17 6L20 6L22 10L19 12L19 14L21 17L18 20L15 19L14 22H10L9 19L6 20L3 17L5 14V12L2 10L4 6H7L9 5Z" />
      <Circle cx={12} cy={12} r={3.5} />
    </>
  ),
  undo: <Path d="M9 4L3 10L9 16M3 10H14Q21 10 21 19" />,
  redo: <Path d="M15 4L21 10L15 16M21 10H10Q3 10 3 19" />,
  play: <Path d="M6 3L21 12L6 21Z" />,
  minus: <Path d="M4 12H20" />,
  plus: <Path d="M12 4V20M4 12H20" />,
  check: <Path d="M3 12L9 18L21 6" />,
  search: (
    <>
      <Circle cx={10} cy={10} r={7} />
      <Path d="M15 15L21 21" />
    </>
  ),
  lock: <Path d="M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17" />,
  trash: <Path d="M3 6H21M9 6V3H15V6M5 6L7 21H17L19 6M10 10V17M14 10V17" />,
  edit: <Path d="M3 21L4 16L17 3L21 7L8 20ZM14 6L18 10" />,
  archive: <Path d="M3 4H21V9H3ZM5 9V20H19V9M10 13H14" />,
  person: (
    <>
      <Circle cx={12} cy={7} r={4} />
      <Path d="M4 21Q4 14 12 14T20 21Z" />
    </>
  ),
  swap: <Path d="M7 21V3L3 7M7 3L11 7M17 3V21L13 17M17 21L21 17" />,
  info: (
    <>
      <Circle cx={12} cy={12} r={10} />
      <Path d="M12 11V17M12 7V7.2" />
    </>
  ),
  trend: <Path d="M3 18L9 12L13 15L21 6M14 6H21V13" />,
  book: <Path d="M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21" />,
  grid: <Path d="M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z" />,
  expand: <Path d="M4 10V4H10M14 4H20V10M4 14V20H10M14 20H20V14" />,
};
export type IconName = keyof typeof shapes;
const directional = new Set<IconName>(['back', 'forward', 'chevron', 'undo', 'redo', 'play']);

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  mirrored?: boolean;
}

export function Icon({ name, size = 24, color, mirrored = directional.has(name) }: IconProps) {
  const { colors } = useTheme();
  return (
    <View
      testID={`icon-${name}`}
      accessible={false}
      importantForAccessibility="no"
      style={mirrored && I18nManager.isRTL && { transform: [{ scaleX: -1 }] }}
    >
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color ?? colors.text}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        accessible={false}
        importantForAccessibility="no"
      >
        {shapes[name]}
      </Svg>
    </View>
  );
}
