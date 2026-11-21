import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'artifacts/**',
      'playwright-report/**',
      'test-results/**',
      'coverage/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser },
    },
  },
  {
    files: ['src/core/**/*.ts'],
    languageOptions: {
      globals: {},
    },
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'src/core must stay free of the DOM.' },
        { name: 'document', message: 'src/core must stay free of the DOM.' },
        { name: 'localStorage', message: 'src/core must stay free of the DOM.' },
        { name: 'sessionStorage', message: 'src/core must stay free of the DOM.' },
        { name: 'navigator', message: 'src/core must stay free of the DOM.' },
        { name: 'fetch', message: 'src/core must not call the network.' },
        { name: 'XMLHttpRequest', message: 'src/core must not call the network.' },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['preact', 'preact/*'],
              message: 'src/core must not import Preact.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['vite.config.ts', 'playwright.config.ts', 'scripts/**/*.ts', 'e2e/**/*.ts', 'src/**/*.test.ts'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
)
