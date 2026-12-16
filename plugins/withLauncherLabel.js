// @ts-check
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');
const { appName } = require('../messages/ar/common.json');

// Expo supplies the default app_name. Android resolves the launcher resource by device locale.
/** @type {import('expo/config-plugins').ConfigPlugin} */
module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/values-ar');
      fs.mkdirSync(dir, { recursive: true });
      const label = appName.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
      fs.writeFileSync(
        path.join(dir, 'memo_daftar_launcher.xml'),
        `<resources>\n  <string name="app_name">${label}</string>\n</resources>\n`,
      );
      return cfg;
    },
  ]);
