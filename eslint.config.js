import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import jsxA11y from 'eslint-plugin-jsx-a11y-x'

const [, noninteractiveOptions] = jsxA11y.configs.recommended.rules['jsx-a11y-x/no-noninteractive-element-interactions']
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommended],
  },
  {
    // Accessibility of raw JSX elements (an <img> without alt, a click handler on a <div>). It reads the
    // source, so it can't see what Mantine components render: the axe check in Cypress covers that.
    // The eslint-community fork of eslint-plugin-jsx-a11y, which supports ESLint 10.
    files: ['**/*.{jsx,tsx}'],
    extends: [jsxA11y.configs.recommended],
    rules: {
      // A form's onKeyDown is the input-method guard (src/shared/lib/ime.ts): it catches the Enter keys
      // bubbling up from the form's inputs, and doesn't make the form a control.
      'jsx-a11y-x/no-noninteractive-element-interactions': [
        'error',
        { ...noninteractiveOptions, form: ['onKeyDown'] },
      ],
    },
  },
  {
    // Cypress specs run in Mocha with Cypress's own globals.
    files: ['cypress/**/*.ts'],
    languageOptions: {
      globals: { ...globals.mocha, cy: 'readonly', Cypress: 'readonly', expect: 'readonly', assert: 'readonly' },
    },
  },
])
