import nextJest from 'next/jest.js'

const createJestConfig = nextJest({
  dir: './',
})

const config = {
  coverageProvider: 'v8' as const,
  // Each test starts with empty mock calls, so no file has to clear them by hand.
  clearMocks: true,
  testEnvironment: 'jsdom',
  globalSetup: '<rootDir>/jest.global-setup.ts',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
}

// next-intl and use-intl ship ES modules only. next/jest ignores every package
// in node_modules, so the list below lets SWC transform these packages and
// their formatjs dependencies.
const esmPackages = ['next-intl', 'use-intl', '@formatjs', 'intl-messageformat', '@schummar']

export default async function jestConfig() {
  const nextConfig = await createJestConfig(config)()
  return {
    ...nextConfig,
    transformIgnorePatterns: [
      `/node_modules/(?!(${esmPackages.join('|')})/)`,
      '^.+\\.module\\.(css|sass|scss)$',
    ],
  }
}
