import tsParser from '@typescript-eslint/parser'
import betterTailwindcss from 'eslint-plugin-better-tailwindcss'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['**/dist', '**/node_modules']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      'prefer-const': 'off',
    },
  },
  {
    files: [
      'packages/ar-cards-editor/client/**/*.{ts,tsx}',
      'packages/editor-ui/**/*.{ts,tsx}',
    ],
    extends: [betterTailwindcss.configs.recommended],
    settings: {
      'better-tailwindcss': {
        entryPoint: 'packages/ar-cards-editor/client/src/styles.css',
        tsconfig: 'tsconfig.json',
        detectComponentClasses: true,
        selectors: {
          extends: [
            {
              kind: 'callee',
              name: '^cns$',
              match: [{ type: 'strings' }, { type: 'objectKeys' }],
            },
          ],
        },
      },
    },
    rules: {
      'better-tailwindcss/enforce-consistent-line-wrapping': [
        'warn',
        { printWidth: 80, strictness: 'loose' },
      ],
      'better-tailwindcss/enforce-canonical-classes': 'off',
      'better-tailwindcss/no-unknown-classes': 'error',
      'better-tailwindcss/enforce-consistent-variable-syntax': 'warn',
      'better-tailwindcss/enforce-consistent-important-position': 'warn',
      'better-tailwindcss/enforce-shorthand-classes': 'warn',
    },
  },
])
