import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
import type { Change, State } from '../domain/round';
import { MISTAKE_TYPE_IDS } from '../domain/mistakeTypes';

export const setting = sqliteTable('setting', {
  key: text().primaryKey(),
  value: text().notNull(),
});

export const profile = sqliteTable('profile', {
  id: text().primaryKey(),
  name: text().notNull(),
  color: text().notNull(),
  createdAt: integer('created_at').notNull(),
  archivedAt: integer('archived_at'),
});

export const passage = sqliteTable(
  'passage',
  {
    id: text().primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    startAyah: integer('start_ayah').notNull(),
    endAyah: integer('end_ayah').notNull(),
    createdAt: integer('created_at').notNull(),
    lastRoundAt: integer('last_round_at'),
  },
  (t) => [
    uniqueIndex('passage_range').on(t.profileId, t.startAyah, t.endAyah),
    // Parent key for the ownership constraint on rounds.
    uniqueIndex('passage_owner').on(t.id, t.profileId),
    check(
      'passage_bounds',
      sql`${t.startAyah} >= 1 AND ${t.startAyah} <= ${t.endAyah} AND ${t.endAyah} <= 6236`,
    ),
  ],
);

export const round = sqliteTable(
  'round',
  {
    id: text().primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    passageId: text('passage_id').notNull(),
    status: text({ enum: ['active', 'done'] }).notNull(),
    startedAt: integer('started_at').notNull(),
    endedAt: integer('ended_at'),
    activeMs: integer('active_ms').notNull().default(0),
    revealedStartAyah: integer('revealed_start_ayah').notNull(),
    revealedEndAyah: integer('revealed_end_ayah').notNull(),
    quranDataVersion: text('quran_data_version').notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.passageId, t.profileId],
      foreignColumns: [passage.id, passage.profileId],
    }).onDelete('cascade'),
    uniqueIndex('one_active_round')
      .on(t.profileId)
      .where(sql`${t.status} = 'active'`),
    index('round_history').on(t.passageId, t.startedAt),
    index('profile_rounds').on(t.profileId, t.startedAt),
    check('round_status', sql`${t.status} IN ('active','done')`),
    check('round_duration', sql`${t.activeMs} >= 0`),
    check(
      'revealed_bounds',
      sql`${t.revealedStartAyah} >= 1 AND ${t.revealedStartAyah} <= ${t.revealedEndAyah} AND ${t.revealedEndAyah} <= 6236`,
    ),
  ],
);

export const mark = sqliteTable(
  'mark',
  {
    id: text().primaryKey(),
    roundId: text('round_id')
      .notNull()
      .references(() => round.id, { onDelete: 'cascade' }),
    type: text({ enum: MISTAKE_TYPE_IDS }).notNull(),
    startWord: integer('start_word').notNull(),
    endWord: integer('end_word').notNull(),
    wordCount: integer('word_count').notNull(),
    textSnapshot: text('text_snapshot', { mode: 'json' }).$type<string[]>().notNull(),
    quranDataVersion: text('quran_data_version').notNull(),
    linkedAyah: integer('linked_ayah'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('mark_span').on(t.roundId, t.type, t.startWord, t.endWord),
    check('mark_type', sql`${t.type} IN ${MISTAKE_TYPE_IDS}`.inlineParams()),
    check(
      'mark_bounds',
      sql`${t.startWord} >= 1 AND ${t.startWord} <= ${t.endWord} AND ${t.endWord} <= 77429 AND ${t.wordCount} = ${t.endWord} - ${t.startWord} + 1`,
    ),
    check(
      'mark_link',
      sql`${t.linkedAyah} IS NULL OR (${t.type} = 'mutashabih' AND ${t.linkedAyah} BETWEEN 1 AND 6236)`,
    ),
    check(
      'mark_snapshot',
      sql`json_valid(${t.textSnapshot}) AND json_type(${t.textSnapshot}) = 'array' AND json_array_length(${t.textSnapshot}) > 0`,
    ),
  ],
);

// Local listener state. Manual backups carry canonical rounds and marks only.
export const session = sqliteTable('round_session', {
  roundId: text('round_id')
    .primaryKey()
    .references(() => round.id, { onDelete: 'cascade' }),
  revision: integer().notNull(),
  selection: text({ mode: 'json' }).$type<State['selection']>(),
  editing: integer({ mode: 'boolean' }).notNull(),
  cursor: integer().notNull(),
});

export const history = sqliteTable(
  'round_change',
  {
    roundId: text('round_id')
      .notNull()
      .references(() => round.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
    change: text({ mode: 'json' }).$type<Change>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.roundId, t.position] })],
);
