import baseConfig from "../../packages/config-eslint/base.mjs";

export default [
  ...baseConfig,
  {
    // Regras específicas do NestJS
    rules: {
      // Construtores com muitos parâmetros são normais em injeção de dependência
      "@typescript-eslint/no-explicit-any": "warn",
      // Decoradores do Nest exigem classes — sem restrict
      "@typescript-eslint/no-extraneous-class": "off",
    },
  },
];
