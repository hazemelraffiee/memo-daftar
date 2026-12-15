import { resources } from '../index';

describe('i18n resources', () => {
  it('has the app name in both languages', () => {
    expect(resources.ar.common.appName).toBe('دفتر الحفظ');
    expect(resources.en.common.appName).toBe('Memo Daftar');
  });
});
