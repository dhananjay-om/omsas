module.exports = {
  extends: ['@omsaas/config/eslint-node'],
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
  },
};
