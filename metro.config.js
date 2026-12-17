const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { getDefaultConfig } = require('expo/metro-config');
const frozen = require('./scripts/data/synthetic.json');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('db');
// Keep ordinary bundles independent of the ignored developer database.
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === './fixture.json' && context.originModulePath === __dirname + '/src/dev/spike/store.ts') {
    if (process.env.NODE_ENV === 'production' && process.env.EXPO_PUBLIC_SHOW_DEV !== '1')
      return context.resolveRequest(context, './empty.json', platform);
    const bytes = readFileSync(__dirname + '/src/dev/spike/fixture.json');
    if (
      createHash('sha256').update(bytes).digest('hex') !==
      '794f0fdde109400294def0e8bb0fe94c1fe95ad62ce9a2cc20b9fcaaf1836a4d'
    )
      throw new Error('Expected the generated synthetic spike fixture');
  }
  if (name === '../../artifacts/synthetic/quran.db') {
    if (process.env.EXPO_PUBLIC_SYNTHETIC_DB !== '1') return { type: 'empty' };
    const bytes = readFileSync(__dirname + '/artifacts/synthetic/quran.db');
    if (createHash('sha256').update(bytes).digest('hex') !== frozen.sha256)
      throw new Error('Expected the frozen synthetic database');
  }
  return context.resolveRequest(context, name, platform);
};
module.exports = config;
