// ESLint flat config: Expo's rules + Prettier compatibility + two project rules:
//  1. Logical style properties only (RTL): no left/right, marginLeft/Right, paddingLeft/Right,
//     borderLeft*/borderRight*, textAlign 'left'/'right' (use start/end, marginStart, …).
//  2. No string literals in JSX: every user-visible string comes from messages/ (i18n).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

const PHYSICAL_KEYS = [
  'left',
  'right',
  'marginLeft',
  'marginRight',
  'paddingLeft',
  'paddingRight',
  'borderLeftWidth',
  'borderRightWidth',
  'borderLeftColor',
  'borderRightColor',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
];
const keyPattern = `^(${PHYSICAL_KEYS.join('|')})$`;

const directionRules = [
  {
    selector: `Property[key.name=/${keyPattern}/]`,
    message:
      'Use logical style props (start/end, marginStart/End, paddingStart/End, borderStart*/borderEnd*) so RTL works.',
  },
  {
    selector: `Property[key.value=/${keyPattern}/]`,
    message: 'Use logical style props so RTL works.',
  },
  {
    selector: "Property[key.name='textAlign'][value.value=/^(left|right)$/]",
    message: "Use textAlign 'auto' (or omit it); 'left'/'right' break RTL.",
  },
  {
    selector: "Property[key.name='writingDirection'][value.value='ltr']",
    message: "Don't force LTR; let the language decide.",
  },
];

module.exports = defineConfig([
  expoConfig,
  prettier,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', 'coverage/*', '.expo/*', 'expo-env.d.ts'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...directionRules],
      'react/jsx-no-literals': ['error', { noStrings: true, ignoreProps: true, allowedStrings: [] }],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', '**/__tests__/**'],
    rules: { 'react/jsx-no-literals': 'off' },
  },
  {
    files: ['scripts/**/*.{js,mjs}', 'plugins/**/*.js', '*.config.js'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly' } },
  },
]);
