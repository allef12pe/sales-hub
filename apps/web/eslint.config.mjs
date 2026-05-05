import baseConfig from "../../packages/config-eslint/base.mjs";
import reactHooks from "eslint-plugin-react-hooks";
import nextPlugin from "@next/eslint-plugin-next";

export default [
  ...baseConfig,
  {
    plugins: {
      "react-hooks": reactHooks,
      "@next/next": nextPlugin,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...nextPlugin.configs.recommended.rules,
      // React Server Components exportam funções async — não é problema
      "@typescript-eslint/require-await": "off",
      // Web tem cases legítimos onde dependency exhaustive bloqueia patterns
      // intencionais (effect que roda só na montagem, etc.) — vira warn
      "react-hooks/exhaustive-deps": "warn",
    },
  },
];
