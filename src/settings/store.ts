import { eq } from 'drizzle-orm';

import { setting } from '@/db/schema';
import { getUserDb } from '@/db/user';

export type SettingKey =
  | 'language'
  | 'tips_enabled'
  | 'theme'
  | 'rtl_reload_guard'
  | 'current_profile_id'
  | 'onboarding_name'
  | 'show_weak_spots_default'
  | 'hidden_types'
  | 'quran_font_scale'
  | `round_weak_${string}`;

export function getSetting(key: SettingKey, db = getUserDb()): string | null {
  return db.select().from(setting).where(eq(setting.key, key)).get()?.value ?? null;
}

export function setSetting(key: SettingKey, value: string | null, db = getUserDb()): void {
  if (value === null) db.delete(setting).where(eq(setting.key, key)).run();
  else
    db.insert(setting)
      .values({ key, value })
      .onConflictDoUpdate({ target: setting.key, set: { value } })
      .run();
}

export function tipsEnabled() {
  return !['0', 'false'].includes(getSetting('tips_enabled') ?? 'true');
}
