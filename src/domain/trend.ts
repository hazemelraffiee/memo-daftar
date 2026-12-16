import { MISTAKE_TYPE_IDS, type MistakeTypeId } from './mistakeTypes';
import type { Round } from './round';

export interface Attempt extends Pick<Round, 'id' | 'startedAt' | 'activeMs'> {
  marks: readonly { type: MistakeTypeId }[];
}

function counts(value: (type: MistakeTypeId) => number) {
  return Object.fromEntries(MISTAKE_TYPE_IDS.map((type) => [type, value(type)])) as Record<
    MistakeTypeId,
    number
  >;
}

// Finished attempts for one passage, in chart order (oldest first).
export function trend(attempts: readonly Attempt[]) {
  return attempts.map(({ marks, id, startedAt, activeMs }) => {
    const byType = counts(() => 0);
    for (const mark of marks) byType[mark.type]++;
    return { id, startedAt, activeMs, total: marks.length, byType };
  });
}

export function comparison(points: ReturnType<typeof trend>, id: string) {
  const index = points.findIndex((point) => point.id === id);
  if (index < 0) return undefined;
  const current = points[index]!,
    previous = points[index - 1];
  return {
    current,
    previous,
    delta: previous
      ? {
          total: current.total - previous.total,
          activeMs: current.activeMs - previous.activeMs,
          byType: counts((type) => current.byType[type] - previous.byType[type]),
        }
      : null,
  };
}
