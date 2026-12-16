import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

// Deliberately narrow: TypeScript (tsc -b) already checks types and unused code, and Prettier owns
// formatting. ESLint is here for the React hook rules the compiler can't see.
export default tseslint.config(
  { ignores: ['dist/', 'public/', 'functions/', 'scripts/', 'test-results/', 'playwright-report/'] },
  {
    files: ['src/**/*.{ts,tsx}', 'e2e/**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
);
