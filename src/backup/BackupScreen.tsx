import { reloadAppAsync } from 'expo';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, View } from 'react-native';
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
      <AppText accessibilityRole="header" weight="semiBold" variant="title">
        {t('preview')}
      </AppText>
      <AppText muted>{date}</AppText>
      {(['profiles', 'passages', 'rounds', 'marks'] as const).map((key) => (
        <View
          key={key}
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
      if (action === 'share') await shareFile(t('export'));
      else {
        const input = await pickFile();
        if (input !== null) setPreview(previewFile(input));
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
        <Modal visible animationType="none" onRequestClose={() => {}}>
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              padding: spacing.xl,
              gap: spacing.lg,
              backgroundColor: colors.background,
            }}
          >
            <AppText accessibilityLiveRegion="polite" variant="title" weight="semiBold">
              {t('done')}
            </AppText>
            <Button
              testID="backup-finish"
              kind="primary"
              label={t('restart')}
              onPress={() => void reloadAppAsync('restore').catch(() => Alert.alert(t('restartError')))}
            />
          </View>
        </Modal>
      ) : preview ? (
        <>
          <Summary preview={preview} />
          <AppText>{t('mergeHelp')}</AppText>
          <Button kind="primary" testID="backup-merge" label={t('merge')} onPress={() => confirm('merge')} />
          <AppText>{t('replaceHelp')}</AppText>
          <Button testID="backup-replace" label={t('replace')} onPress={() => confirm('replace')} />
          <Button testID="backup-cancel" label={tc('cancel')} onPress={() => setPreview(undefined)} />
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
                testID="backup-export"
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
            testID="backup-import"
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
