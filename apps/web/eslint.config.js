import baseConfig from "../../packages/config-eslint/base.js";

export default [
  ...baseConfig,
  {
    rules: {
      // React Server Components exportam funções async — não é problema
      "@typescript-eslint/require-await": "off",
    },
  },
];
