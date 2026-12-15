import { strict as assert } from 'node:assert';
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';

type Address = { gid: number; surah: number; number: number };
type Reference = {
  info: { id: number; surah_id: number; number: number };
  ayah_ids: number[];
  ayah_to_number: number | null;
};
export type Heading = { surah: number; ayah: number; similar: { notes: string; ayahs: Reference[] }[] };

export function plainText(html: string) {
  assert(
    typeof html === 'string' &&
      !/[\uD800-\uDFFF\uFFFD]/u.test(html) &&
      !html.includes(String.fromCharCode(0)),
    'invalid note',
  );
  function visit(node: DefaultTreeAdapterMap['childNode']): string {
    if ('value' in node) return node.value;
    if (!('tagName' in node) || ['script', 'style', 'template'].includes(node.tagName)) return '';
    if (node.tagName === 'br') return '\n';
    const body = node.childNodes.map(visit).join('');
    return /^(p|div|li|h[1-6]|tr|blockquote)$/.test(node.tagName) ? '\n' + body + '\n' : body;
  }
  const note = parseFragment(html)
    .childNodes.map(visit)
    .join('')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/gu, ' ')
    .replace(/ *\n[ \n]*/g, '\n')
    .trim();
  assert(note, 'empty note');
  return note;
}

// Internal consistency only. A complete table comparison is mandatory before building.
export function inspect(data: Heading[]) {
  assert(Array.isArray(data));
  const addresses = new Map<number, Address>();
  const reverse = new Map<string, number>();
  const headings = new Set<string>();
  const unique = new Map<string, { note: string; ids: number[] }>();
  let entries = 0,
    ranges = 0;
  for (const { surah, ayah, similar } of data) {
    const key = JSON.stringify([surah, ayah]);
    assert(!headings.has(key) && Array.isArray(similar) && similar.length, 'invalid heading');
    headings.add(key);
    for (const entry of similar) {
      entries++;
      const note = plainText(entry.notes);
      const members = new Set<number>();
      assert(Array.isArray(entry.ayahs));
      for (const { info, ayah_ids: ids, ayah_to_number: end } of entry.ayahs) {
        const { id, number, surah_id: s } = info;
        assert(
          Array.isArray(ids) &&
            ids.length &&
            (ids.length === 1 ? end === null : end === number + ids.length - 1),
          'range end',
        );
        if (ids.length > 1) ranges++;
        for (const [offset, gid] of ids.entries()) {
          const n = number + offset;
          assert(
            Number.isInteger(s) &&
              s >= 1 &&
              s <= 114 &&
              Number.isInteger(number) &&
              number >= 1 &&
              n <= 286 &&
              Number.isInteger(id) &&
              id >= 1 &&
              gid === id + offset &&
              gid <= 6236,
            'reference',
          );
          const address = JSON.stringify([s, n]);
          const old = addresses.get(gid);
          assert(
            (!old || (old.surah === s && old.number === n)) && (reverse.get(address) ?? gid) === gid,
            'conflicting ID',
          );
          addresses.set(gid, { gid, surah: s, number: n });
          reverse.set(address, gid);
          members.add(gid);
        }
      }
      assert(members.has(reverse.get(key) ?? 0), 'missing heading in entry');
      const ids = [...members].sort((a, b) => a - b);
      unique.set(JSON.stringify([note, ids]), { note, ids });
    }
  }
  const groups = [...unique.keys()].sort().map((key, i) => ({ id: i + 1, ...unique.get(key)! }));
  return {
    groups,
    addresses: [...addresses.values()].sort((a, b) => a.gid - b.gid),
    stats: { headings: headings.size, entries, groups: groups.length, ranges, ids: addresses.size },
  };
}

export function mapGroups(candidate: ReturnType<typeof inspect>, ayahs: readonly Address[]) {
  for (const { gid, surah, number } of candidate.addresses) {
    const row = ayahs[gid - 1];
    assert(
      row?.gid === gid && row.surah === surah && row.number === number,
      'ayah mapping mismatch at ' + gid,
    );
  }
  return candidate.groups;
}
