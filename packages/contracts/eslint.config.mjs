import baseConfig from "../config-eslint/base.mjs";

export default [
  {
    // Ignora artefatos do build (TS source é a fonte da verdade)
    ignores: ["src/**/*.js", "src/**/*.js.map", "src/**/*.d.ts", "src/**/*.d.ts.map", "dist/**"],
  },
  ...baseConfig,
];
