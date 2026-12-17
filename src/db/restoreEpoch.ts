import type { UserDb } from './user';

// A handle with no saved session has revision zero. After a restore even that revision
// (or a reused revision on a newly opened session) must never authorize an old write.
const epochs = new WeakMap<UserDb, number>();
export const restoreEpoch = (db: UserDb) => epochs.get(db) ?? 0;
export function restored(db: UserDb) {
  epochs.set(db, restoreEpoch(db) + 1);
}
