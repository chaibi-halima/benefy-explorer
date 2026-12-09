/** @type {import('jest').Config} */
module.exports = {
  // jest-fixed-jsdom = jsdom + les globals fetch/Request/Response de Node (requis par MSW)
  testEnvironment: 'jest-fixed-jsdom',
  testEnvironmentOptions: { customExportConditions: [''] },
  roots: ['<rootDir>/src'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  transform: {
    '^.+\\.(t|j)sx?$': ['@swc/jest', { jsc: { transform: { react: { runtime: 'automatic' } } } }],
  },
  // MSW est épinglé en 2.7.x : les versions suivantes dépendent de paquets ESM-only incompatibles avec Jest
  moduleNameMapper: {
    '\\.(css|scss)$': 'identity-obj-proxy',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // Les stories ne sont pas exécutées par Jest mais par Storybook (`npx storybook tools test run`) :
  // les compter ici ferait baisser la couverture de code qui est bien testé, ailleurs.
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.stories.tsx', '!src/mocks/**', '!src/main.tsx', '!src/test/**'],
  // Seuil « cliquet » : juste sous le niveau atteint, pour qu'une baisse fasse échouer la CI.
  // On le remonte quand la couverture progresse. Plus strict sur src/api : toutes les requêtes y passent.
  // Instructions et fonctions y restent à 90 : SWC rattache du code aux lignes `export type … = z.infer<…>`
  // (comptées non exécutées), et deux replis défensifs sont inatteignables sous Jest (cf. TEST-1).
  coverageThreshold: {
    global: { statements: 90, branches: 85, functions: 85, lines: 90 },
    './src/api/': { statements: 90, branches: 95, functions: 90, lines: 100 },
  },
};
