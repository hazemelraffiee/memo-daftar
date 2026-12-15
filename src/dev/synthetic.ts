import { importDatabaseFromAssetAsync, openDatabaseAsync } from 'expo-sqlite';
import { version } from '../../scripts/data/synthetic.json';

type Counts = { surahs: number; ayahs: number; words: number; groups: number; pairs: number };
const name = 'quran.db';

async function inspectCopy() {
  const db = await openDatabaseAsync(name, { useNewConnection: true });
  try {
    await db.execAsync('PRAGMA query_only=ON');
    const meta = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key='data_version'");
    if (meta?.value !== version) return null;
    return await db.getFirstAsync<Counts>(`SELECT
      (SELECT count(*) FROM surah) AS surahs,
      (SELECT count(*) FROM ayah) AS ayahs,
      (SELECT count(*) FROM word) AS words,
      (SELECT count(*) FROM mutashabih_group) AS groups,
      (SELECT count(*) FROM similar_pair) AS pairs`);
  } finally {
    await db.closeAsync();
  }
}

export async function readSynthetic(assetId: number) {
  await importDatabaseFromAssetAsync(name, { assetId });
  const existing = await inspectCopy().catch(() => null);
  if (existing) return existing;
  await importDatabaseFromAssetAsync(name, { assetId, forceOverwrite: true });
  const fresh = await inspectCopy();
  if (!fresh) throw new Error('Unexpected synthetic data version');
  return fresh;
}
