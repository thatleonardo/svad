// Testes unitários: regras puras, sem banco (arquivos *.spec.ts em src).
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: 'src',
  testRegex: '.*\.spec\.ts$',
  collectCoverageFrom: ['**/*.ts', '!**/*.module.ts', '!main.ts', '!worker.ts'],
  coverageDirectory: '../coverage/unit',
};
