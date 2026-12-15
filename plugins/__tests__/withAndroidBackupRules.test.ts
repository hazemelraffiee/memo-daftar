// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../withAndroidBackupRules');

describe('Android Auto Backup rules', () => {
  it.each([
    ['data_extraction_rules.xml', plugin.dataExtractionRulesXml()],
    ['full_backup_content.xml', plugin.fullBackupContentXml()],
  ])('%s includes only user.db and its WAL', (_name: string, xml: string) => {
    const includes = [...xml.matchAll(/<include domain="file" path="([^"]+)" \/>/g)].map((m) => m[1]);
    expect(new Set(includes)).toEqual(new Set(['SQLite/user.db', 'SQLite/user.db-wal']));
    expect(xml).not.toContain('quran.db');
  });

  it('has no exclude outside an include (lint FullBackupContent, fatal in release)', () => {
    for (const xml of [plugin.dataExtractionRulesXml(), plugin.fullBackupContentXml()] as string[]) {
      const includes = [...xml.matchAll(/<include domain="file" path="([^"]+)" \/>/g)].map((m) => m[1] ?? '');
      const excludes = [...xml.matchAll(/<exclude domain="file" path="([^"]+)" \/>/g)].map((m) => m[1] ?? '');
      for (const e of excludes) expect(includes.some((i) => e.startsWith(i))).toBe(true);
    }
  });

  it('covers both cloud backup and device transfer on Android 12+', () => {
    const xml: string = plugin.dataExtractionRulesXml();
    expect(xml).toContain('<cloud-backup>');
    expect(xml).toContain('<device-transfer>');
  });
});
