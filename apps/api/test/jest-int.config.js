// Testes de integração: API completa contra PostgreSQL real (arquivos *.int-spec.ts em test).
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '..',
  testRegex: 'test/.*\\.int-spec\\.ts$',
  testTimeout: 30000,
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.module.ts', '!src/main.ts', '!src/worker.ts', '!src/**/*.spec.ts'],
  coverageDirectory: 'coverage/integracao',
};
