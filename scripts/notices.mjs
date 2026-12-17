// Keep the original notices offline, grouped by identical text.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const read = (path) => readFileSync(path, 'utf8');
const texts = new Map();
function add(name, path) {
  const body = read(path);
  texts.set(body, [...(texts.get(body) ?? []), name]);
}
add('Memo Daftar · MIT', 'LICENSE');
add('KFGQPC HAFS 2.2', 'assets/fonts/kfgqpc/LICENSE.txt');
add('IBM Plex Sans Arabic · OFL 1.1', 'assets/fonts/ibm-plex-sans-arabic/OFL.txt');
// Two packages omit the license file. Use the Expo monorepo license and standard Apache terms.
const fallback = {
  'expo-router': 'node_modules/expo/LICENSE',
  'drizzle-orm': 'node_modules/typescript/LICENSE.txt',
};
for (const [name, version] of Object.entries(JSON.parse(read('package.json')).dependencies)) {
  const dir = 'node_modules/' + name;
  const pkg = JSON.parse(read(dir + '/package.json'));
  const file = readdirSync(dir).find((f) => /^license(\.md|\.txt)?$/i.test(f));
  if (pkg.version !== version || (!file && !fallback[name])) throw Error('Check notice for ' + name);
  add(name + ' ' + version + ' · ' + pkg.license, file ? dir + '/' + file : fallback[name]);
}
writeFileSync(
  'src/data/notices.json',
  JSON.stringify([...texts].map(([body, names]) => ({ body, names }))) + '\n',
);
