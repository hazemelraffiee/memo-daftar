import { isMistakeTypeId, type MistakeTypeId } from '../mistakeTypes';

export interface Span {
  startWord: number;
  endWord: number;
}

export interface Mark extends Span {
  id: string;
  roundId: string;
  type: MistakeTypeId;
  wordCount: number;
  textSnapshot: string[];
  quranDataVersion: string;
  linkedAyah: number | null;
  createdAt: number;
}

export interface Change {
  before: Mark | null;
  after: Mark | null;
}

export interface Round {
  id: string;
  profileId: string;
  passageId: string;
  startedAt: number;
  endedAt: number | null;
  status: 'active' | 'done';
  activeMs: number;
  revealedStartAyah: number;
  revealedEndAyah: number;
  quranDataVersion: string;
}

export interface State {
  round: Round;
  selection: { anchor: number; focus: number } | null;
  marks: readonly Mark[];
  history: readonly Change[];
  cursor: number;
  editing: boolean;
  // Process-local clock anchor. Always null after opening from disk.
  runningSince: number | null;
}

export type Action =
  | { kind: 'tap'; word: number; visible: Span }
  | { kind: 'toggle'; type: MistakeTypeId; snapshot?: { id: string; version: string; slices: string[] } }
  | { kind: 'remove'; id: string }
  | { kind: 'link'; id: string; ayah: number | null }
  | { kind: 'undo' | 'redo' | 'clear' | 'previous' | 'next' }
  | { kind: 'background' | 'foreground' | 'tick' | 'finish' | 'resume' | 'edit' | 'review' };

export function selected({ selection }: State): Span | null {
  if (!selection) return null;
  const { anchor, focus } = selection;
  return { startWord: Math.min(anchor, focus), endWord: Math.max(anchor, focus) };
}

// With no previous selection the UI also lists these marks for one-tap removal.
export function marksAt(state: State, word: number) {
  return state.marks.filter((m) => m.startWord <= word && word <= m.endWord);
}

export function matching(state: State, type: MistakeTypeId) {
  const span = selected(state);
  return state.marks.find(
    (m) => m.type === type && m.startWord === span?.startWord && m.endWord === span.endWord,
  );
}

function apply(state: State, change: Change, forward: boolean, cursor: number): State {
  const [remove, add] = forward ? [change.before, change.after] : [change.after, change.before];
  const marks = state.marks.filter((m) => m.id !== remove?.id);
  if (remove && marks.length === state.marks.length) throw new Error('Missing mark');
  if (add) {
    if (marks.some((m) => m.id === add.id)) throw new Error('Duplicate mark ID');
    marks.push(add);
    marks.sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
  }
  return { ...state, marks, selection: null, cursor };
}

function record(state: State, before: Mark | null, after: Mark | null): State {
  const history = state.history.slice(0, state.cursor);
  const last = history.at(-1);
  // A chooser response belongs to its add. One undo removes both (R-42).
  if (before && after && last?.after?.id === before.id && !last.before)
    history[history.length - 1] = { before: null, after };
  else history.push({ before, after });
  return apply({ ...state, history }, { before, after }, true, history.length);
}

export function checkAyah(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 6236) throw new Error('Invalid ayah');
}

function transition(state: State, action: Action, now: number): State {
  const { round, selection, history, cursor } = state;
  const active = round.status === 'active';
  switch (action.kind) {
    case 'background':
      return { ...state, runningSince: null };
    case 'foreground':
      return active ? { ...state, runningSince: state.runningSince ?? now } : state;
    case 'tick':
      return state;
    case 'finish':
      if (!active) return state;
      return {
        ...state,
        round: { ...round, status: 'done', endedAt: now },
        runningSince: null,
        selection: null,
      };
    case 'resume':
      if (active) return state;
      return {
        ...state,
        round: { ...round, status: 'active', endedAt: null },
        editing: false,
        runningSince: now,
      };
    case 'edit':
      return active ? state : { ...state, editing: true };
    case 'review':
      return active ? state : { ...state, editing: false, selection: null };
  }
  if (!active && !state.editing) throw new Error('Review is read-only');
  switch (action.kind) {
    case 'clear':
      return { ...state, selection: null };
    case 'tap': {
      const { word, visible } = action;
      if (
        !Number.isInteger(word) ||
        word < 1 ||
        word > 77429 ||
        word < visible.startWord ||
        word > visible.endWord
      )
        throw new Error('Word outside reveal');
      return {
        ...state,
        selection:
          selection?.anchor === word || selection?.focus === word
            ? null
            : { anchor: selection?.anchor ?? word, focus: word },
      };
    }
    case 'previous':
      return { ...state, round: { ...round, revealedStartAyah: Math.max(1, round.revealedStartAyah - 1) } };
    case 'next':
      return { ...state, round: { ...round, revealedEndAyah: Math.min(6236, round.revealedEndAyah + 1) } };
    case 'toggle': {
      const span = selected(state);
      if (!span) return state;
      const existing = matching(state, action.type);
      if (existing) return record(state, existing, null);
      const data = action.snapshot;
      if (
        !isMistakeTypeId(action.type) ||
        !data?.version ||
        !data.id ||
        !data.slices.length ||
        data.slices.some((s) => typeof s !== 'string' || !s.length)
      )
        throw new Error('Invalid mark');
      return record(state, null, {
        ...span,
        id: data.id,
        roundId: round.id,
        type: action.type,
        wordCount: span.endWord - span.startWord + 1,
        textSnapshot: [...data.slices],
        quranDataVersion: data.version,
        linkedAyah: null,
        createdAt: now,
      });
    }
    case 'remove':
    case 'link': {
      const mark = state.marks.find((m) => m.id === action.id);
      if (!mark) throw new Error('Unknown mark');
      if (action.kind === 'remove') return record(state, mark, null);
      if (mark.type !== 'mutashabih') throw new Error('Invalid link');
      if (action.ayah !== null) checkAyah(action.ayah);
      return mark.linkedAyah === action.ayah
        ? state
        : record(state, mark, { ...mark, linkedAyah: action.ayah });
    }
    case 'undo':
      return cursor ? apply(state, history[cursor - 1]!, false, cursor - 1) : state;
    case 'redo':
      return cursor < history.length ? apply(state, history[cursor]!, true, cursor + 1) : state;
  }
}

export function reduceRound(state: State, action: Action, now: number): State {
  if (!Number.isSafeInteger(now) || now < 0) throw new Error('Invalid time');
  const since = state.runningSince;
  if (since !== null && now > since) {
    state = {
      ...state,
      runningSince: now,
      round: { ...state.round, activeMs: state.round.activeMs + (now - since) },
    };
  }
  return transition(state, action, now);
}
