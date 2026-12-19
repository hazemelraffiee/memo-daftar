import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { currentLanguage, formatNumber } from '@/i18n';
import { Avatar } from '@/profiles/Avatar';
import { displayName } from '@/profiles/displayName';
import { ColorField, NameField } from '@/profiles/ProfileFields';
import { useProfiles } from '@/profiles/useProfiles';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export default function ProfileEditor() {
  const { t } = useTranslation('screens');
  const { t: tc } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { current, active, archived, nextColor, apply } = useProfiles();
  const { colors } = useTheme();
  const saved = [...active, ...archived].find((p) => p.id === id);
  const [name, setName] = useState(saved?.name ?? '');
  const [color, setColor] = useState<string>(saved?.color ?? nextColor);
  const nameRequired = !name.trim();
  const last = saved?.archivedAt === null && active.length === 1;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/settings/profiles');
  }

  function save() {
    if (apply((store) => (saved ? store.edit(saved.id, name, color) : store.add(name, color)))) close();
  }

  function confirm(action: 'archive' | 'delete') {
    if (!saved || last) return;
    const body = t(`profiles.${action}Body`, {
      name: saved.name,
      total: formatNumber(saved.rounds, currentLanguage()),
    });
    Alert.alert(
      t(`profiles.${action}`),
      current?.id === id ? `${body}\n${t('profiles.currentWarning')}` : body,
      [
        { text: tc('cancel'), style: 'cancel' },
        {
          text: t(`profiles.${action}`),
          style: action === 'delete' ? 'destructive' : 'default',
          onPress: () => {
            if (apply((store) => store[action](saved))) close();
          },
        },
      ],
    );
  }

  if (id && !saved) return <Redirect href="/settings/profiles" />;
  return (
    <Screen title={t(saved ? 'profiles.edit' : 'profiles.add')}>
      <Avatar large name={name} color={color} />
      <NameField name={name} onChange={setName} onSubmitEditing={nameRequired ? undefined : save} />
      <ColorField color={color} onChange={setColor} />
      <Button
        label={t(saved ? 'profiles.save' : 'profiles.add')}
        testID="profile-save"
        kind="primary"
        full
        disabled={nameRequired}
        accessibilityHint={nameRequired ? t('profiles.nameRequired') : undefined}
        onPress={save}
      />
      {nameRequired ? <AppText variant="caption">{t('profiles.nameRequired')}</AppText> : null}
      {saved?.archivedAt === null && current?.id !== saved.id && (
        <Button
          kind="text"
          icon="play"
          testID={`use-${saved.id}`}
          label={t('profiles.useName', { name: displayName(saved, [...active, ...archived]) })}
          onPress={() => {
            if (apply((store) => store.select(saved.id))) router.dismissTo('/');
          }}
        />
      )}
      <Button kind="text" label={tc('cancel')} onPress={close} />
      {saved ? (
        <View
          style={{
            marginTop: spacing.lg,
            paddingTop: spacing.lg,
            borderTopWidth: 1,
            borderColor: colors.border,
            gap: spacing.md,
          }}
        >
          {last ? (
            <AppText muted>{t('profiles.last')}</AppText>
          ) : (
            <>
              {saved.archivedAt === null ? (
                <Button
                  label={t('profiles.archive')}
                  kind="text"
                  icon="archive"
                  testID="profile-archive"
                  onPress={() => confirm('archive')}
                />
              ) : null}
              <Button
                label={t('profiles.deleteCount', { total: formatNumber(saved.rounds, currentLanguage()) })}
                testID="profile-delete"
                kind="danger"
                icon="trash"
                onPress={() => confirm('delete')}
              />
            </>
          )}
        </View>
      ) : null}
    </Screen>
  );
}
