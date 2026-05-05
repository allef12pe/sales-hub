# =============================================================================
# Dockerfile — @sales-hub/web (Next.js 14 standalone)
# Build context: raiz do monorepo  (docker build -f apps/web/Dockerfile .)
#
# Estágios:
#   base     → Node 20 Alpine + pnpm
#   deps     → instala TODAS as dependências
#   builder  → next build (output standalone)
#   runner   → copia apenas .next/standalone + static + public
# =============================================================================

# ─── base ────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS base

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

# ─── deps ────────────────────────────────────────────────────────────────────
FROM base AS deps

# Manifests do workspace root
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./

# Manifests dos pacotes locais que o web consome
COPY packages/config-typescript/package.json ./packages/config-typescript/
COPY packages/config-eslint/package.json     ./packages/config-eslint/
COPY packages/contracts/package.json         ./packages/contracts/

# Manifest do próprio app
COPY apps/web/package.json ./apps/web/

# Instala tudo (devDeps incluídos — Next precisa deles para build)
RUN pnpm install --frozen-lockfile

# ─── builder ─────────────────────────────────────────────────────────────────
FROM deps AS builder

# Copia source dos pacotes locais
COPY packages/ ./packages/

# Copia source do app web
COPY apps/web/ ./apps/web/

WORKDIR /app/apps/web

# Variáveis NEXT_PUBLIC_ precisam estar disponíveis em build time
# (Next.js as injeta no bundle JS durante a compilação).
# Valores reais são passados via --build-arg no CI.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY

ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}

# Ativa standalone output (necessário para o runner stage)
ENV NEXT_STANDALONE=true

# Compila contracts → dist/ pra resolver imports `@sales-hub/contracts` corretamente
WORKDIR /app
RUN cd packages/contracts && pnpm build

WORKDIR /app/apps/web
# next build gera .next/standalone/ com tudo que é necessário em runtime
RUN npx next build

# ─── runner ──────────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Usuário não-root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# standalone/ é um servidor Node.js autocontido (não precisa de node_modules)
COPY --from=builder --chown=appuser:appgroup \
  /app/apps/web/.next/standalone ./

# Arquivos estáticos (CSS, JS, imagens) servidos pelo servidor standalone
COPY --from=builder --chown=appuser:appgroup \
  /app/apps/web/.next/static ./apps/web/.next/static

# Arquivos públicos (favicon, robots.txt, etc.)
COPY --from=builder --chown=appuser:appgroup \
  /app/apps/web/public ./apps/web/public

USER appuser

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/ || exit 1

# O servidor standalone do Next.js fica em apps/web/server.js
# (caminho relativo ao monorepo dentro do standalone output)
CMD ["node", "apps/web/server.js"]
