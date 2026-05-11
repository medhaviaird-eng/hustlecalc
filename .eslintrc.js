module.exports = {
  overrides: [
    {
      files: ['scripts/build.js', 'scripts/build-*.js'],
      rules: {
        'no-unused-vars': 'off',
        'semi': 'off',
        'quotes': 'off',
        'semi': 'off',
        'comma-dangle': 'off',
        'no-console': 'off',
      },
    },
  ],
};
