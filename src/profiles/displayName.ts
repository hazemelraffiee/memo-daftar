import type { Profile } from '@/db/profiles';
import { currentLanguage, formatNumber } from '@/i18n';

export const NAME_MAX = 40;

// Use creation order across both lists so archiving does not renumber namesakes.
export function displayName(p: Profile, all: Profile[]) {
  const matches = all.filter((other) => other.name === p.name);
  if (matches.length < 2) return p.name;
  matches.sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const position = matches.findIndex((other) => other.id === p.id) + 1;
  return `${p.name} (${formatNumber(position, currentLanguage())})`;
}
