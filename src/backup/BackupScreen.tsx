import { reloadAppAsync } from 'expo';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { focusAfterLayout } from '@/components/focus';
import { Alert, Modal, ScrollView, Text, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { previewFile, RestoreError, type Mode } from '@/db/backup';
import { profiles } from '@/db/profiles';
import { BackupError } from '@/domain/backup';
import { currentLanguage, formatNumber, numberLocale } from '@/i18n';
import { usePassages } from '@/passages/PassageProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';
import { pickFile, shareFile, SizeError } from './files';

type Preview = ReturnType<typeof previewFile>;
const number = (n: number) => formatNumber(n, currentLanguage());

function Summary({ preview }: { preview: Preview }) {
  const { t } = useTranslation('backup');
  const { colors } = useTheme();
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  useEffect(() => {
    focusAfterLayout(heading);
  }, []);
  const date = new Intl.DateTimeFormat(numberLocale(currentLanguage()), {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(preview.exportedAt);
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radii.lg,
        padding: spacing.lg,
        gap: spacing.sm,
      }}
    >
      <AppText ref={heading} accessibilityRole="header" weight="semiBold" variant="title">
        {t('preview')}
      </AppText>
      <AppText muted>{date}</AppText>
      {(['profiles', 'passages', 'rounds', 'marks'] as const).map((key) => (
        <View
          key={key}
          accessible
          accessibilityLabel={[t(key), number(preview.incoming[key])].join(' · ')}
          style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm }}
        >
          <AppText>{t(key)}</AppText>
          <AppText weight="semiBold">{number(preview.incoming[key])}</AppText>
        </View>
      ))}
      {preview.incoming.rounds ? <AppText muted>{t('synthetic')}</AppText> : null}
    </View>
  );
}

export function BackupScreen() {
  const { t } = useTranslation('backup');
  const { t: tc } = useTranslation();
  const source = usePassages();
  const { colors } = useTheme();
  const [saved] = useState(() => profiles().read());
  const hasProfile = !!saved.current;
  const hasRounds = [...saved.active, ...saved.archived].some((p) => p.rounds > 0);
  const [preview, setPreview] = useState<Preview>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const share = useRef<React.ComponentRef<typeof View>>(null);
  const pick = useRef<React.ComponentRef<typeof View>>(null);
  const restart = useRef<React.ComponentRef<typeof View>>(null);
  const complete = useRef<React.ComponentRef<typeof Text>>(null);
  const locked = useRef(false);
  function error(e: unknown, fallback: 'readError' | 'writeError' | 'shareError') {
    Alert.alert(
      t(
        e instanceof SizeError
          ? 'size'
          : e instanceof BackupError || e instanceof RestoreError
            ? e.code
            : fallback,
      ),
    );
  }
  async function open(action: 'share' | 'pick') {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      if (action === 'share') {
        await shareFile(t('export'));
        focusAfterLayout(share);
      } else {
        const input = await pickFile();
        if (input !== null) {
          if (typeof source === 'string') throw new RestoreError('incompatible');
          setPreview(previewFile(input, undefined, source));
        } else focusAfterLayout(pick);
      }
    } catch (e) {
      error(e, action === 'share' ? 'shareError' : 'readError');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function confirm(mode: Mode) {
    if (!preview || locked.current) return;
    Alert.alert(
      t(mode === 'merge' ? 'confirmMerge' : 'confirmReplace'),
      t(mode === 'merge' ? 'mergeWarning' : 'replaceWarning', {
        profiles: number(preview.local.profiles),
        rounds: number(preview.local.rounds),
      }),
      [
        { text: tc('cancel'), style: 'cancel' },
        {
          text: t(mode),
          style: mode === 'replace' ? 'destructive' : 'default',
          onPress: () => {
            if (locked.current) return;
            locked.current = true;
            try {
              preview.confirm(mode);
              setPreview(undefined);
              setDone(true);
            } catch (e) {
              locked.current = false;
              error(e, 'writeError');
            }
          },
        },
      ],
    );
  }
  return (
    <Screen title={t('title')}>
      {done ? (
        <Modal
          visible
          testID="restore-modal"
          animationType="none"
          onShow={() => focusAfterLayout(complete)}
          onRequestClose={() => focusAfterLayout(restart)}
        >
          <SafeAreaView accessibilityViewIsModal style={{ flex: 1, backgroundColor: colors.background }}>
            <ScrollView
              testID="restore-scroll"
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: 'center',
                padding: spacing.xl,
                gap: spacing.lg,
                backgroundColor: colors.background,
              }}
            >
              <AppText
                ref={complete}
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                variant="title"
                weight="semiBold"
              >
                {t('done')}
              </AppText>
              <Button
                ref={restart}
                testID="backup-finish"
                kind="primary"
                label={t('restart')}
                onPress={() => void reloadAppAsync('restore').catch(() => Alert.alert(t('restartError')))}
              />
            </ScrollView>
          </SafeAreaView>
        </Modal>
      ) : preview ? (
        <>
          <Summary preview={preview} />
          <AppText>{t('mergeHelp')}</AppText>
          <Button kind="primary" testID="backup-merge" label={t('merge')} onPress={() => confirm('merge')} />
          <AppText>{t('replaceHelp')}</AppText>
          <Button testID="backup-replace" label={t('replace')} onPress={() => confirm('replace')} />
          <Button
            testID="backup-cancel"
            label={tc('cancel')}
            onPress={() => {
              setPreview(undefined);
              focusAfterLayout(pick);
            }}
          />
        </>
      ) : (
        <>
          {hasProfile ? (
            <View style={{ gap: spacing.md, marginBottom: spacing.lg }}>
              <AppText variant="title" weight="semiBold" accessibilityRole="header">
                {t('copy')}
              </AppText>
              <AppText>{t('privacy')}</AppText>
              {hasRounds || (source && typeof source === 'object') ? (
                <AppText muted>{t('synthetic')}</AppText>
              ) : null}
              <Button
                ref={share}
                testID="backup-export"
                accessibilityState={{ busy, disabled: busy }}
                disabled={busy}
                kind="primary"
                label={t('export')}
                onPress={() => void open('share')}
              />
            </View>
          ) : null}
          <AppText variant="title" weight="semiBold" accessibilityRole="header">
            {t('restore')}
          </AppText>
          <AppText>{t('chooseHelp')}</AppText>
          <Button
            ref={pick}
            testID="backup-import"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            kind={hasProfile ? 'secondary' : 'primary'}
            label={t('choose')}
            onPress={() => void open('pick')}
          />
          {busy ? <AppText accessibilityLiveRegion="polite">{t('busy')}</AppText> : null}
        </>
      )}
    </Screen>
  );
}
