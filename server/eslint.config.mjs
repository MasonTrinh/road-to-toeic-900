// ESLint for the API server only; it lives here so the web's Next build does not pick it up. Prettier owns the layout; these rules catch mistakes and keep one way of writing.
import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    files: ['**/*.js'],
    ignores: ['**/node_modules/**'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.node },
    rules: {
      ...js.configs.recommended.rules,
      // `{ builtAt, sourceHash, ...files } = bundle` drops fields on purpose.
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
          message:
            'Export a function declaration (`export async function name(request) { … }`), not an arrow constant.',
        },
      ],
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
    },
  },
];
