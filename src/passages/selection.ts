import type { Passages } from './PassageProvider';

export type Index = Passages['read']['index'];
export type Selection = ReturnType<Index['range']>;
export type RangeParams = {
  profileId: string;
  startAyah: string;
  endAyah: string;
  version: string;
};

export function rangeParams(profileId: string, version: string, range: Selection): RangeParams {
  return { profileId, version, startAyah: String(range.startAyah), endAyah: String(range.endAyah) };
}

export function resolveSelection(source: Passages, currentId: string, params: Partial<RangeParams>) {
  if (params.profileId !== currentId || params.version !== source.version) return;
  const { startAyah, endAyah } = params;
  if (
    typeof startAyah !== 'string' ||
    typeof endAyah !== 'string' ||
    !/^[1-9]\d{0,3}$/.test(startAyah) ||
    !/^[1-9]\d{0,3}$/.test(endAyah) ||
    +startAyah > +endAyah ||
    +endAyah > source.last.gid
  )
    return;
  return source.read.index.range(+startAyah, +endAyah);
}
