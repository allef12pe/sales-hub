import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    env: {
      NEXT_PUBLIC_API_URL: "http://localhost:4000",
      NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      // Arquivos que devem ser medidos
      include: ["src/**/*.{ts,tsx}"],
      // Sem lógica: pages thin wrappers, barrel exports, config, UI base
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/test/**",
        "src/app/layout.tsx",
        "src/app/page.tsx",
        "src/app/providers.tsx",
        "src/app/auth/**",               // páginas OAuth — difíceis de testar em jsdom
        "src/app/(authenticated)/**",   // thin wrappers — lógica testada nas features
        "src/shared/ui/**",         // componentes Shadcn sem lógica
        "src/shared/config/**",     // variáveis de ambiente
        "src/shared/lib/supabase.ts",
        "src/shared/lib/query-client.ts",
        "src/shared/lib/utils.ts",
        "src/shared/api/index.ts",
        "src/**/index.ts",          // barrel exports
        "src/entities/**",
        "src/widgets/index.ts",         // barrel export apenas
        "src/middleware.ts",        // testado em integration/e2e
      ],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60,
        statements: 70,
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
});
