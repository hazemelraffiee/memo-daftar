import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appName } from '../../messages/ar/common.json';
import english from '../../messages/en/common.json';
import config from '../../app.config';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../withLauncherLabel');

it('generates only the Arabic launcher override, including on repeated prebuilds', async () => {
  const root = mkdtempSync(join(tmpdir(), 'launcher-'));
  try {
    const app = config({ config: { name: '', slug: '' }, projectRoot: root } as Parameters<typeof config>[0]);
    expect(app.name).toBe(english.appName);
    expect(app.plugins).toContain('./plugins/withLauncherLabel.js');
    expect(app.plugins).toContainEqual(['expo-localization', { supportsRTL: true }]);
    const mod = plugin(app).mods.android.dangerous;
    const input = {
      modRequest: { platformProjectRoot: root, platform: 'android', modName: 'dangerous' },
      modResults: {},
    };
    for (let i = 0; i < 2; i++) {
      await mod(input);
      expect(readFileSync(join(root, 'app/src/main/res/values-ar/memo_daftar_launcher.xml'), 'utf8')).toBe(
        `<resources>\n  <string name="app_name">${appName}</string>\n</resources>\n`,
      );
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
