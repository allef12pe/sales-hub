/** @type {import('next').NextConfig} */
const nextConfig = {
  // Saída standalone — necessário para o Dockerfile copiar apenas o mínimo
  // sem precisar de node_modules completo em produção.
  // Em Windows local, symlinks exigem modo desenvolvedor — aplicar só em CI/Docker.
  output: process.env.NEXT_STANDALONE === "true" ? "standalone" : undefined,

  // Transpila pacotes locais do monorepo que usam TypeScript diretamente
  // (sem build step próprio, como @sales-hub/contracts).
  transpilePackages: ["@sales-hub/contracts"],

  // Desativa o header X-Powered-By por segurança
  poweredByHeader: false,
};

export default nextConfig;
