import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing, withAlpha, palettes } from '@/theme/tokens';
import { AppText } from './AppText';
import { focusAfterLayout } from './focus';

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  testID?: string;
  children: ReactNode;
}
export function Sheet({ visible, onClose, title, testID, children }: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  const { bottom } = useSafeAreaInsets();
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  return (
    <Modal
      testID={testID && `${testID}-modal`}
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onShow={() => focusAfterLayout(heading)}
    >
      <View style={{ flex: 1, backgroundColor: withAlpha(palettes.dark.background, 0.54) }}>
        <Pressable
          accessibilityLabel={t('close')}
          accessibilityRole="button"
          onPress={onClose}
          style={{ flex: 1, minHeight: minTapTarget }}
        />
        <View
          testID={testID}
          style={{
            flexShrink: 1,
            maxHeight: '88%',
            backgroundColor: colors.surface,
            borderTopStartRadius: radii.lg,
            borderTopEndRadius: radii.lg,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: bottom + spacing.lg,
            gap: spacing.md,
          }}
        >
          <View
            style={{
              height: 4,
              width: 36,
              borderRadius: radii.pill,
              alignSelf: 'center',
              backgroundColor: colors.textMuted,
            }}
          />
          {title && (
            <AppText ref={heading} variant="title" weight="semiBold" accessibilityRole="header">
              {title}
            </AppText>
          )}
          {children}
        </View>
      </View>
    </Modal>
  );
}
