import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '.claude/worktrees',
      'dist',
      'dev-dist',
      'coverage',
      'test-results',
      'playwright-report',
      'refarances',
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2023, globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // 3D code: R3F animates by mutating three.js objects and view models inside useFrame, outside
    // React render. The React Compiler immutability rule does not apply to that pattern.
    files: [
      'src/apparatus/**/*.{ts,tsx}',
      'src/experiments/*/scene/**/*.tsx',
      'src/experiments/*/theory/**/*.tsx',
    ],
    rules: { 'react-hooks/immutability': 'off', 'react-refresh/only-export-components': 'off' },
  },
  {
    // Stage modules and shared UI files export a module object or helpers next to their panels.
    files: ['src/experiments/*/stages/**/*.tsx', 'src/ui/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // The simulation core must stay pure TypeScript: no React, no three.js, no DOM.
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-*', 'three', 'three/*', '@react-three/*'],
              message: 'src/sim must stay pure TypeScript.',
            },
            {
              group: [
                '**/app/**',
                '**/ui/**',
                '**/apparatus/**',
                '**/experiments/**',
                '**/storage/**',
              ],
              message: 'src/sim must not depend on app layers.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);
