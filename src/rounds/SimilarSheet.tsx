import { focusAfterLayout } from '@/components/focus';
import { useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import type { Passages } from '@/passages/PassageProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';
import { Notes, useAddress } from './Comparison';
import type { Session } from './session';

export type Sheet = { ayah: number; markId?: string; returnFocus: () => void };
export function SimilarSheet({
  source,
  session,
  sheet,
  close,
}: {
  source: Passages;
  session: Session;
  sheet: Sheet;
  close: () => void;
}) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const address = useAddress(source);
  const { ayah, markId } = sheet;
  const dismiss = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    focusAfterLayout(dismiss);
  }, []);
  const choices = useMemo(() => (markId ? source.similar.choices(ayah) : []), [source, ayah, markId]);
  return (
    <View
      style={{
        position: 'absolute',
        bottom: 0,
        start: 0,
        end: 0,
        maxHeight: '88%',
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderTopStartRadius: radii.lg,
        borderTopEndRadius: radii.lg,
        padding: spacing.md,
        gap: spacing.sm,
        elevation: 5,
      }}
    >
      <ScrollView contentContainerStyle={{ gap: spacing.sm }}>
        <View style={{ flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <AppText style={{ flex: 1 }} weight="semiBold" variant="caption" muted>
            {t('rangePicker.test')}
          </AppText>
          <Button
            ref={dismiss}
            testID="similar-close"
            label={t(markId ? 'tips.skipLink' : 'tips.close')}
            onPress={close}
          />
        </View>
        {markId ? (
          <>
            <AppText weight="bold">{t('tips.choose')}</AppText>
            {choices.length ? (
              choices.map(({ gid, curated }) => (
                <Button
                  key={gid}
                  testID={`link-${gid}`}
                  label={t(curated ? 'tips.curated' : 'tips.computed', { address: address(gid) })}
                  onPress={() => {
                    if (session.send({ kind: 'link', id: markId, ayah: gid })) close();
                  }}
                />
              ))
            ) : (
              <AppText muted>{t('tips.missing')}</AppText>
            )}
          </>
        ) : (
          <Notes source={source} ayah={ayah} />
        )}
      </ScrollView>
    </View>
  );
}
