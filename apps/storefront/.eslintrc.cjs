module.exports = {
  extends: ['next/core-web-vitals'],
  rules: {
    // Pre-existing <img> usages in storefront pages — suppress until migrated to next/image
    '@next/next/no-img-element': 'off',
  },
};
