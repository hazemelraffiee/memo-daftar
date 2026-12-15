// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../withAndroidBackupRules');

describe('Android Auto Backup rules', () => {
  it.each([
    ['data_extraction_rules.xml', plugin.dataExtractionRulesXml()],
    ['full_backup_content.xml', plugin.fullBackupContentXml()],
  ])('%s includes user.db and excludes quran.db', (_name: string, xml: string) => {
    expect(xml).toContain('<include domain="file" path="SQLite/user.db" />');
    expect(xml).toContain('<exclude domain="file" path="SQLite/quran.db" />');
    expect(xml).not.toContain('<include domain="file" path="SQLite/quran.db" />');
  });

  it('covers both cloud backup and device transfer on Android 12+', () => {
    const xml: string = plugin.dataExtractionRulesXml();
    expect(xml).toContain('<cloud-backup>');
    expect(xml).toContain('<device-transfer>');
  });
});
