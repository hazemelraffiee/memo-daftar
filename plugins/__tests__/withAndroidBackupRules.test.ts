import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import config from '../../app.config';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../withAndroidBackupRules');

it('generates the restricted full-backup agent and exact file allowlists on every prebuild', async () => {
  const root = mkdtempSync(join(tmpdir(), 'daftar-backup-'));
  try {
    const app = config({ config: { name: '', slug: '' }, projectRoot: root } as Parameters<typeof config>[0]);
    expect(app.plugins).toContain('./plugins/withAndroidBackupRules.js');
    const mods = plugin(app).mods.android;
    const main = join(root, 'app/src/main');
    const agent = app.android?.package + '.DaftarBackupAgent';
    const application = { $: { 'android:label': '@string/app_name' } };
    const request = { platformProjectRoot: root, platform: 'android' };
    const read = (file: string) => readFileSync(join(main, file), 'utf8');
    const tags = (file: string) => read('res/xml/' + file).match(/<\/?[a-z][^>]*>/g);
    const include = '<include domain="file" path="SQLite/user.db" />';
    for (let i = 0; i < 2; i++) {
      await mods.dangerous({ modRequest: { ...request, modName: 'dangerous' }, modResults: {} });
      await mods.manifest({
        modRequest: { ...request, modName: 'manifest' },
        modResults: { manifest: { application: [application] } },
      });
      expect(application.$).toEqual({
        'android:label': '@string/app_name',
        'android:backupAgent': agent,
        'android:allowBackup': 'true',
        'android:fullBackupOnly': 'true',
        'android:backupInForeground': 'false',
        'android:fullBackupContent': '@xml/full_backup_content',
        'android:dataExtractionRules': '@xml/data_extraction_rules',
      });
      const source = read('java/' + agent.replaceAll('.', '/') + '.java');
      expect(source).toContain('package ' + app.android?.package + ';');
      expect(source).toMatch(/checkpoint\(database\);\s*}\s*super\.onFullBackup\(output\)/);
      expect(source).toContain('PRAGMA wal_checkpoint(TRUNCATE)');
      expect(source).toContain('new File(getFilesDir(), "SQLite/user.db")');
      expect(tags('full_backup_content.xml')).toEqual([
        '<full-backup-content>',
        include,
        '</full-backup-content>',
      ]);
      expect(tags('data_extraction_rules.xml')).toEqual([
        '<data-extraction-rules>',
        '<cloud-backup>',
        include,
        '</cloud-backup>',
        '<device-transfer>',
        include,
        '</device-transfer>',
        '</data-extraction-rules>',
      ]);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
