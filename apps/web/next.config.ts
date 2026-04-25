import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Saída standalone — necessário para o Dockerfile copiar apenas o mínimo
  // sem precisar de node_modules completo em produção.
  output: "standalone",

  // Transpila pacotes locais do monorepo que usam TypeScript diretamente
  // (sem build step próprio, como @sales-hub/contracts).
  transpilePackages: ["@sales-hub/contracts"],

  // Desativa o header X-Powered-By por segurança
  poweredByHeader: false,
};

export default nextConfig;
