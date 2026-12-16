import { count, eq, getTableColumns } from 'drizzle-orm';

import { getSetting, setSetting } from '@/settings/store';
import { newId } from './id';
import { profile, round } from './schema';
import { getUserDb } from './user';

export const profileColors = {
  jade: '#246B55',
  blue: '#315F9A',
  plum: '#815188',
  clay: '#A34E35',
  ochre: '#886117',
} as const;

export type Profile = typeof profile.$inferSelect & { rounds: number };

function details(input: string, color: string) {
  const name = input.trim();
  if (!name || !/^#[0-9a-f]{6}$/i.test(color)) throw new Error('Invalid profile');
  return { name, color };
}

export function profiles(db = getUserDb()) {
  function read() {
    const rows = db
      .select({ ...getTableColumns(profile), rounds: count(round.id) })
      .from(profile)
      .leftJoin(round, eq(profile.id, round.profileId))
      .groupBy(profile.id)
      .orderBy(profile.createdAt, profile.id)
      .all();
    const active = rows.filter((p) => p.archivedAt === null);
    const archived = rows.filter((p) => p.archivedAt !== null);
    const id = getSetting('current_profile_id', db);
    const current = active.find((p) => p.id === id) ?? active[0];
    const colors = Object.values(profileColors);
    const nextColor =
      colors.find((c) => !rows.some((p) => p.color === c)) ?? colors[rows.length % colors.length]!;
    return { active, archived, current, nextColor };
  }

  // Every mutation and any resulting change of current profile commit together.
  function change(action: () => void) {
    return db.transaction(() => {
      action();
      const state = read();
      setSetting('current_profile_id', state.current?.id ?? null, db);
      return state;
    });
  }

  function remove(p: Profile, permanent: boolean) {
    return change(() => {
      const { active, archived } = read();
      const saved = [...active, ...archived].find((row) => row.id === p.id);
      if (!saved || saved.name !== p.name || saved.rounds !== p.rounds || saved.archivedAt !== p.archivedAt)
        throw new Error('Profile changed since confirmation');
      if (saved.archivedAt === null && active.length === 1) throw new Error('Last active profile');
      if (permanent) db.delete(profile).where(eq(profile.id, p.id)).run();
      else db.update(profile).set({ archivedAt: Date.now() }).where(eq(profile.id, p.id)).run();
    });
  }

  return {
    read,
    add: (name: string, color: string, firstLanguage?: 'ar' | 'en') =>
      change(() => {
        const id = newId();
        db.insert(profile)
          .values({ id, ...details(name, color), createdAt: Date.now() })
          .run();
        setSetting('current_profile_id', id, db);
        if (firstLanguage) {
          setSetting('language', firstLanguage, db);
          setSetting('onboarding_name', null, db);
        }
      }),
    edit: (id: string, name: string, color: string) =>
      change(() => {
        db.update(profile).set(details(name, color)).where(eq(profile.id, id)).run();
      }),
    select: (id: string) =>
      change(() => {
        if (!read().active.some((p) => p.id === id)) throw new Error('Inactive profile');
        setSetting('current_profile_id', id, db);
      }),
    restore: (id: string) =>
      change(() => {
        db.update(profile).set({ archivedAt: null }).where(eq(profile.id, id)).run();
      }),
    archive: (p: Profile) => remove(p, false),
    delete: (p: Profile) => remove(p, true),
  };
}
