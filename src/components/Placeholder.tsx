import { Link, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppText } from './AppText';
import { Button } from './Button';
import { Screen } from './Screen';

export interface PlaceholderLink {
  href: Href;
  label: string;
}

/** Skeleton screen used until the phase that builds it (see docs/ROADMAP.md). */
export function Placeholder({
  title,
  body,
  phase,
  links = [],
}: {
  title: string;
  body: string;
  phase: string;
  links?: PlaceholderLink[];
}) {
  const { t } = useTranslation();
  return (
    <Screen title={title}>
      <AppText variant="title" weight="bold" accessibilityRole="header">
        {title}
      </AppText>
      <AppText>{body}</AppText>
      <AppText variant="caption" muted>
        {t('comingIn', { phase })}
      </AppText>
      {links.map((l) => (
        <Link key={String(l.href)} href={l.href} asChild>
          <Button label={l.label} />
        </Link>
      ))}
    </Screen>
  );
}
