# =============================================================================
# Dockerfile — @sales-hub/api (NestJS + Prisma)
# Build context: raiz do monorepo  (docker build -f apps/api/Dockerfile .)
#
# Estágios:
#   base     → Node 20 Alpine + pnpm
#   deps     → instala TODAS as dependências (dev + prod)
#   builder  → compila TypeScript + gera Prisma Client
#   runner   → imagem final mínima, apenas runtime
# =============================================================================

# ─── base ────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS base

# Instala pnpm globalmente (mesma versão do .npmrc / engines)
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

# ─── deps ────────────────────────────────────────────────────────────────────
# Copia apenas manifests primeiro → Docker cacheia a camada de install
# enquanto o código fonte não mudar.
FROM base AS deps

# Manifests do workspace root
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./

# Manifests dos pacotes locais que a API consome
COPY packages/config-typescript/package.json ./packages/config-typescript/
COPY packages/config-eslint/package.json     ./packages/config-eslint/
COPY packages/contracts/package.json         ./packages/contracts/

# Manifest da própria API
COPY apps/api/package.json ./apps/api/

# Instala tudo (devDeps incluídos — precisamos do compilador).
# --ignore-scripts: postinstall do apps/api chama `prisma generate`, mas o
# schema ainda não foi copiado nesta camada (vem só no builder stage).
# O builder stage roda `prisma generate` explicitamente lá.
RUN pnpm install --frozen-lockfile --ignore-scripts

# ─── builder ─────────────────────────────────────────────────────────────────
FROM deps AS builder

# Copia o código-fonte dos pacotes locais
COPY packages/ ./packages/

# Copia o código-fonte da API
COPY apps/api/ ./apps/api/

# Compila contracts → dist/ (api resolve via package.json#main → ./dist/index.js)
RUN cd packages/contracts && pnpm build

# Gera o Prisma Client (escreve em node_modules/.prisma)
RUN cd apps/api && npx prisma generate --schema=prisma/schema.prisma

# Compila TypeScript → dist/
RUN cd apps/api && npx nest build

# ─── runner ──────────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

# Manifests para instalar apenas prod deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/config-typescript/package.json ./packages/config-typescript/
COPY packages/config-eslint/package.json     ./packages/config-eslint/
COPY packages/contracts/package.json         ./packages/contracts/
COPY apps/api/package.json                   ./apps/api/

# Instala somente dependências de produção.
# --ignore-scripts: evita rodar postinstall (que chama `prisma generate`),
# pois o cliente Prisma já é copiado do builder stage abaixo.
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

# Copia artefatos de build
COPY --from=builder /app/apps/api/dist    ./apps/api/dist

# Copia schema Prisma (necessário em runtime para query engine)
COPY --from=builder /app/apps/api/prisma  ./apps/api/prisma

# Copia Prisma Client gerado. O `output` no schema.prisma define
# path explícito (apps/api/node_modules/.prisma/client) pra evitar
# o path imprevisível que pnpm cria por default.
COPY --from=builder /app/apps/api/node_modules/.prisma \
                         ./apps/api/node_modules/.prisma

# Usuário não-root — boa prática de segurança em containers
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

WORKDIR /app/apps/api

EXPOSE 4000

# Healthcheck interno: Docker Swarm usa isso para routing mesh
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:4000/api/health || exit 1

CMD ["node", "dist/main"]
