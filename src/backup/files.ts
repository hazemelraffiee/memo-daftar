import Constants from 'expo-constants';
import { getDocumentAsync } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { exportFile } from '@/db/backup';
import { BackupError } from '@/domain/backup';

const limit = 16 * 1024 * 1024;
export class SizeError extends Error {}

export async function shareFile(dialogTitle: string) {
  const folder = new Directory(Paths.cache, 'manual-backups');
  folder.create({ idempotent: true });
  // Android returns when the chooser closes, potentially before the recipient reads.
  // Never reuse a URI or report delivery. Prune old copies on subsequent exports.
  const now = Date.now();
  for (const old of folder.list())
    if (old instanceof File && (old.lastModified ?? now) < now - 3600000) old.delete();
  const file = new File(folder, `MemoDaftar-${now}.memodaftar`);
  const data = exportFile(Constants.expoConfig?.version ?? 'unknown');
  file.create();
  try {
    await file.write(data);
    if (file.size > limit) throw new SizeError();
    await shareAsync(file.uri, { dialogTitle, mimeType: 'application/octet-stream' });
  } catch (error) {
    if (file.exists) file.delete();
    throw error;
  }
}

export async function pickFile() {
  const picked = await getDocumentAsync({ type: '*/*', multiple: false, copyToCacheDirectory: true });
  if (picked.canceled) return null;
  const asset = picked.assets[0]!;
  const file = new File(asset.uri);
  try {
    if (!/\.memodaftar$/i.test(asset.name)) throw new BackupError('invalid');
    if (file.size > limit) throw new SizeError();
    const bytes = await file.bytes();
    const text = new TextDecoder().decode(bytes);
    // Decoders may silently substitute U+FFFD. Never persist lossy snapshots.
    const encoded = new TextEncoder().encode(text);
    if (encoded.length !== bytes.length || !bytes.every((byte, i) => encoded[i] === byte))
      throw new BackupError('invalid');
    return text;
  } finally {
    if (file.exists) file.delete();
  }
}
