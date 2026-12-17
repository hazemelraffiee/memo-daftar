import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { profileCheck, profileColors } from '@/theme/profileColors';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, minTapTarget, radii, spacing, typeScale } from '@/theme/tokens';

const checkMark = '✓';
export function NameField({ name, onChange }: { name: string; onChange: (value: string) => void }) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText weight="semiBold">{t('profiles.name')}</AppText>
      <TextInput
        testID="profile-name"
        accessibilityLabel={t('profiles.name')}
        value={name}
        onChangeText={onChange}
        autoCorrect={false}
        returnKeyType="done"
        placeholder={t('profiles.hint')}
        placeholderTextColor={colors.textMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: focused ? colors.primary : colors.textMuted,
          },
        ]}
      />
    </View>
  );
}

export function ColorField({ color, onChange }: { color: string; onChange: (value: string) => void }) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  return (
    <>
      <AppText weight="semiBold">{t('profiles.color')}</AppText>
      <View style={styles.swatches}>
        {(Object.keys(profileColors) as (keyof typeof profileColors)[]).map((key) => {
          const value = profileColors[key];
          const selected = value === color;
          return (
            <Pressable
              key={key}
              testID={`color-${key}`}
              accessibilityRole="radio"
              accessibilityLabel={t(`profiles.colors.${key}`)}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(value)}
              style={[styles.swatch, { borderColor: selected ? colors.text : 'transparent' }]}
            >
              <View style={[styles.dot, { backgroundColor: value, borderColor: colors.textMuted }]}>
                {selected ? (
                  <AppText weight="bold" style={styles.check}>
                    {checkMark}
                  </AppText>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    ...typeScale.body,
    fontFamily: fonts.ui,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    borderWidth: 1.5,
    borderRadius: radii.md,
  },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: {
    height: minTapTarget,
    width: minTapTarget,
    borderWidth: 2,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    borderWidth: 1,
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: { color: profileCheck },
});
