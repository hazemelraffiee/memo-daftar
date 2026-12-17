// @ts-check
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

// Metro needs network access in debug. Release uses bundled JS and Android content URIs.
const permissions = [
  'INTERNET',
  'ACCESS_NETWORK_STATE',
  'SYSTEM_ALERT_WINDOW',
  'READ_EXTERNAL_STORAGE',
  'WRITE_EXTERNAL_STORAGE',
];
const manifest = `<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">
${permissions.map((name) => `  <uses-permission android:name="android.permission.${name}" tools:node="remove" />`).join('\n')}
</manifest>
`;

/** @type {import('expo/config-plugins').ConfigPlugin} */
module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/release');
      const file = path.join(dir, 'AndroidManifest.xml');
      fs.mkdirSync(dir, { recursive: true });
      if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') !== manifest)
        throw new Error('Review existing Android release manifest before replacing it');
      fs.writeFileSync(file, manifest);
      return cfg;
    },
  ]);
