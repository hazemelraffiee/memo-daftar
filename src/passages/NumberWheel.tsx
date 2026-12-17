import { useRef } from 'react';
import { focusAfterLayout } from '@/components/focus';
import { useTranslation } from 'react-i18next';
import { Text, FlatList, Modal, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing } from '@/theme/tokens';
import { number } from './Summary';

export interface Choice {
  returnFocus: () => void;
  title: string;
  max: number;
  current: number;
  exact?: boolean;
  select: (value: number) => void;
}

export function NumberWheel({ choice, close }: { choice: Choice; close: () => void }) {
  const { t } = useTranslation('screens');
  const { t: tc } = useTranslation();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const title = useRef<React.ComponentRef<typeof Text>>(null);
  const height = Math.max(minTapTarget, Math.ceil(36 * fontScale)) + spacing.sm;
  return (
    <Modal transparent onShow={() => focusAfterLayout(title)} animationType="none" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <AppText ref={title} variant="title" weight="bold" accessibilityRole="header">
            {choice.title}
          </AppText>
          <AppText muted variant="caption">
            {t('rangePicker.test')}
          </AppText>
          <FlatList
            data={Array.from({ length: choice.max }, (_, i) => i + 1)}
            keyExtractor={String}
            snapToInterval={height}
            initialScrollIndex={choice.max <= 10 ? undefined : Math.max(0, choice.current - 5)}
            getItemLayout={(_, i) => ({ length: height, offset: i * height, index: i })}
            renderItem={({ item }) => {
              const selected = choice.exact !== false && item === choice.current;
              return (
                <Button
                  testID={`choice-${item}`}
                  selected={selected}
                  style={{
                    paddingHorizontal: spacing.xs,
                    height: height - spacing.sm,
                    marginBottom: spacing.sm,
                  }}
                  label={number(item)}
                  onPress={() => {
                    choice.select(item);
                    close();
                  }}
                />
              );
            }}
          />
          <Button testID="choice-cancel" label={tc('cancel')} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#0008',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '85%',
    padding: spacing.lg,
    gap: spacing.sm,
    borderRadius: radii.lg,
  },
});
