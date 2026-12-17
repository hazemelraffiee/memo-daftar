import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../withOfflineRelease');
it('removes network, overlay and storage permissions only in release', async () => {
  const root = mkdtempSync(join(tmpdir(), 'offline-'));
  try {
    const mod = plugin({ name: '', slug: '' }).mods.android.dangerous;
    for (let i = 0; i < 2; i++)
      await mod({
        modRequest: { platformProjectRoot: root, platform: 'android', modName: 'dangerous' },
        modResults: {},
      });
    const xml = readFileSync(join(root, 'app/src/release/AndroidManifest.xml'), 'utf8');
    for (const name of [
      'INTERNET',
      'ACCESS_NETWORK_STATE',
      'SYSTEM_ALERT_WINDOW',
      'READ_EXTERNAL_STORAGE',
      'WRITE_EXTERNAL_STORAGE',
    ])
      expect(xml).toContain(`android.permission.${name}" tools:node="remove"`);
    expect(existsSync(join(root, 'app/src/debug'))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
