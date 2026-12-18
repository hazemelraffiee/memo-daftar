/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testTimeout: 20000,
  transformIgnorePatterns: require('jest-expo/jest-preset').transformIgnorePatterns.map((pattern) =>
    pattern.replace('(?!(.pnpm|', '(?!(uuid/|.pnpm|'),
  ),
  setupFiles: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx,js,jsx}',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    '!src/dev/**',
    '!src/app/**',
  ],
  coverageThreshold: { './src/domain/': { lines: 90 } },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@messages/(.*)$': '<rootDir>/messages/$1',
  },
};
