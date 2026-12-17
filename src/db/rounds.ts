import { and, desc, eq, gte } from 'drizzle-orm';
import {
  checkAyah,
  matching,
  reduceRound,
  selected,
  type Action,
  type Round,
  type State,
} from '../domain/round';
import { newId } from './id';
import { restoreEpoch } from './restoreEpoch';
import type { RoundSource } from './roundSource';
import { history, mark, passage, round, session } from './schema';
import { getUserDb, type UserDb } from './user';

type Command =
  | Exclude<Action, { kind: 'tap' | 'toggle' }>
  | { kind: 'tap'; word: number }
  | Pick<Extract<Action, { kind: 'toggle' }>, 'kind' | 'type'>;
type Transaction = Parameters<Parameters<UserDb['transaction']>[0]>[0];

function active(tx: Transaction, profileId: string) {
  return tx
    .select()
    .from(round)
    .where(and(eq(round.profileId, profileId), eq(round.status, 'active')))
    .get();
}

function checkSlot(tx: Transaction, profileId: string) {
  if (active(tx, profileId)) throw new Error('Profile already has an active round');
}

function prepare(source: RoundSource, state: State, command: Command): Action {
  if (command.kind === 'tap') return { ...command, visible: source.visible(state.round) };
  if (command.kind !== 'toggle') return command;
  const span = selected(state);
  if (!span || matching(state, command.type)) return { kind: 'toggle', type: command.type };
  const visible = source.visible(state.round);
  if (span.startWord < visible.startWord || span.endWord > visible.endWord)
    throw new Error('Span outside reveal');
  return {
    kind: 'toggle',
    type: command.type,
    snapshot: { id: newId(), version: source.version, slices: source.snapshot(span) },
  };
}

function persist(tx: Transaction, prev: State, next: State, revision: number) {
  const { id: roundId, activeMs, status, endedAt, revealedStartAyah, revealedEndAyah } = next.round;
  const values = {
    selection: next.selection,
    editing: next.editing,
    cursor: next.cursor,
    revision: revision + 1,
  };
  if (!revision)
    tx.insert(session)
      .values({ ...values, roundId })
      .run();
  else if (
    !tx
      .update(session)
      .set(values)
      .where(and(eq(session.roundId, roundId), eq(session.revision, revision)))
      .run().changes
  )
    throw new Error('Stale round session');

  if (prev.round !== next.round)
    tx.update(round)
      .set({ activeMs, status, endedAt, revealedStartAyah, revealedEndAyah })
      .where(eq(round.id, roundId))
      .run();

  if (prev.history !== next.history) {
    // A fresh edit replaces the redo suffix, or folds a link into the last add.
    const position = next.cursor - 1;
    tx.delete(history)
      .where(and(eq(history.roundId, roundId), gte(history.position, position)))
      .run();
    tx.insert(history).values({ roundId, position, change: next.history[position]! }).run();
  }
  if (prev.marks === next.marks) return;
  const previous = new Map(prev.marks.map((m) => [m.id, m]));
  for (const m of next.marks) {
    const old = previous.get(m.id);
    previous.delete(m.id);
    if (!old) tx.insert(mark).values(m).run();
    else if (old !== m)
      tx.update(mark)
        .set({ linkedAyah: m.linkedAyah })
        .where(and(eq(mark.roundId, roundId), eq(mark.id, m.id)))
        .run();
  }
  for (const id of previous.keys())
    tx.delete(mark)
      .where(and(eq(mark.roundId, roundId), eq(mark.id, id)))
      .run();
}

export function rounds(source: RoundSource, db = getUserDb()) {
  function open(tx: Transaction, row: Round, runningSince: number | null = null) {
    const epoch = restoreEpoch(db);
    const saved = tx.select().from(session).where(eq(session.roundId, row.id)).get();
    let revision = saved?.revision ?? 0;
    let state: State = {
      round: row,
      runningSince,
      selection: saved?.selection ?? null,
      editing: saved?.editing ?? false,
      cursor: saved?.cursor ?? 0,
      marks: tx.select().from(mark).where(eq(mark.roundId, row.id)).orderBy(mark.createdAt, mark.id).all(),
      history: tx
        .select()
        .from(history)
        .where(eq(history.roundId, row.id))
        .orderBy(history.position)
        .all()
        .map((h) => h.change),
    };
    return {
      get state() {
        return state;
      },
      dispatch(command: Command, now = Date.now()) {
        if (epoch !== restoreEpoch(db)) throw new Error('Stale round session');
        const next = reduceRound(state, prepare(source, state, command), now);
        if (next === state) return state;
        db.transaction((writer) => {
          if (state.round.status === 'done' && next.round.status === 'active')
            checkSlot(writer, row.profileId);
          persist(writer, state, next, revision);
        });
        // Only publish after COMMIT. A failed operation can be retried on this handle.
        revision++;
        state = next;
        return state;
      },
    };
  }
  return {
    start(profileId: string, startAyah: number, endAyah: number, now = Date.now()) {
      checkAyah(startAyah);
      checkAyah(endAyah);
      if (startAyah > endAyah || !source.version || !Number.isSafeInteger(now) || now < 0)
        throw new Error('Invalid round');
      return db.transaction((tx) => {
        checkSlot(tx, profileId);
        const existing = tx
          .select()
          .from(passage)
          .where(
            and(
              eq(passage.profileId, profileId),
              eq(passage.startAyah, startAyah),
              eq(passage.endAyah, endAyah),
            ),
          )
          .get();
        const passageId = existing?.id ?? newId();
        if (existing)
          tx.update(passage)
            .set({ lastRoundAt: Math.max(existing.lastRoundAt ?? 0, now) })
            .where(eq(passage.id, passageId))
            .run();
        else
          tx.insert(passage)
            .values({ id: passageId, profileId, startAyah, endAyah, createdAt: now, lastRoundAt: now })
            .run();
        const row: Round = {
          id: newId(),
          profileId,
          passageId,
          status: 'active',
          startedAt: now,
          endedAt: null,
          activeMs: 0,
          revealedStartAyah: startAyah,
          revealedEndAyah: endAyah,
          quranDataVersion: source.version,
        };
        source.visible(row);
        tx.insert(round).values(row).run();
        return open(tx, row, now);
      });
    },
    active(profileId: string) {
      return db.transaction((tx) => {
        const row = active(tx, profileId);
        return row && open(tx, row);
      });
    },
    load(id: string) {
      return db.transaction((tx) => {
        const row = tx.select().from(round).where(eq(round.id, id)).get();
        return row && open(tx, row);
      });
    },
    delete(id: string) {
      db.transaction((tx) => {
        const row = tx.select().from(round).where(eq(round.id, id)).get();
        if (!row) return;
        tx.delete(round).where(eq(round.id, id)).run();
        const latest = tx
          .select()
          .from(round)
          .where(eq(round.passageId, row.passageId))
          .orderBy(desc(round.startedAt))
          .limit(1)
          .get();
        tx.update(passage)
          .set({ lastRoundAt: latest?.startedAt ?? null })
          .where(eq(passage.id, row.passageId))
          .run();
      });
    },
  };
}
