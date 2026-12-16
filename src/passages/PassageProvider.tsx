import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { analysis } from '@/db/analysis';
import { roundSource } from '@/db/roundSource';
import { rounds } from '@/db/rounds';
import { similar } from '@/rounds/similar';
import { readSynthetic } from '@/dev/synthetic';
import { version } from '../../scripts/data/synthetic.json';

export function connectPassages(client: SQLiteDatabase) {
  client.execSync('PRAGMA query_only=ON');
  const source = roundSource(client);
  if (source.version !== version) throw new Error('Unexpected synthetic data version');
  const read = analysis(client);
  const last = read.index.ayah(6236);
  return {
    client,
    similar: similar(client, read.index),
    version: source.version,
    read,
    last,
    store: rounds(source),
  };
}

async function openPassages() {
  // Finish P1 copy/recovery before retaining a connection to the file.
  const counts = await readSynthetic(require('../../artifacts/synthetic/quran.db'));
  if (!counts || counts.ayahs !== 6236 || counts.words !== 77429 || counts.surahs !== 114)
    throw new Error('Incomplete test data');
  const client = await openDatabaseAsync('quran.db', { useNewConnection: true });
  try {
    return { ...connectPassages(client), counts };
  } catch (error) {
    await client.closeAsync();
    throw error;
  }
}

export type Passages = Awaited<ReturnType<typeof openPassages>>;
type State = Passages | 'loading' | 'error' | null;
const Context = createContext<State>(null);
export const usePassages = () => useContext(Context);

const enabled =
  (__DEV__ || process.env.EXPO_PUBLIC_SHOW_DEV === '1') && process.env.EXPO_PUBLIC_SYNTHETIC_DB === '1';

// One connection and one P2 index per JS runtime, including concurrent mounts.
let pending: Promise<Passages> | undefined;
export function PassageProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(enabled ? 'loading' : null);
  useEffect(() => {
    if (!enabled) return;
    pending ??= openPassages();
    void pending.then(setState, () => setState('error'));
  }, []);
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
