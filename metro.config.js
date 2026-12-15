const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { getDefaultConfig } = require('expo/metro-config');
const frozen = require('./scripts/data/synthetic.json');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('db');
// Keep ordinary bundles independent of the ignored developer database.
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === '../../artifacts/synthetic/quran.db') {
    if (process.env.EXPO_PUBLIC_SYNTHETIC_DB !== '1') return { type: 'empty' };
    const bytes = readFileSync(__dirname + '/artifacts/synthetic/quran.db');
    if (createHash('sha256').update(bytes).digest('hex') !== frozen.sha256)
      throw new Error('Expected the frozen synthetic database');
  }
  return context.resolveRequest(context, name, platform);
};
module.exports = config;
