const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'android/**',
      'ios/**',
      'dist/**',
      'coverage/**',
      '.expo/**',
      'node_modules/**',
    ],
  },
]);
