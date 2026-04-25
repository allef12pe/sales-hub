# ADR 0006 — Deploy: Docker Swarm no VPS Contabo via Traefik

**Data:** 2026-04-24
**Status:** Aceito

## Contexto
VPS Contabo já roda Docker Swarm com Traefik (Let's Encrypt) e redes externas `traefik` e `dozepe`. Stack atual (app legado) exposta em `dash.metodo12p.com.br` com whitelist de IPs.

## Decisão

### Roteamento
- `dash.metodo12p.com.br` → **apps/web** (Next.js, container `sales-hub-web`, porta 3000)
- `api.dash.metodo12p.com.br` → **apps/api** (NestJS, container `sales-hub-api`, porta 4000)
- Ambos atrás de Traefik com `letsencryptresolver` e middleware `whitelist@file`.

### Imagens
- Registry: **GHCR** (`ghcr.io/<org>/sales-hub-web`, `ghcr.io/<org>/sales-hub-api`).
- Tags: `:latest` (main), `:sha-<short>` (imutável por commit), `:staging`.
- Build no GitHub Actions, push no GHCR.

### Deploy
- Trigger: **Portainer webhook** (stack "sales-hub" com auto-update).
- Fluxo: merge em `main` → GH Actions build+push → webhook chama Portainer → `docker service update --image` pega nova tag.

### Hardening (herda do padrão atual)
- `read_only: true`
- `cap_drop: ALL`
- `no-new-privileges: true`
- Resource limits (1 CPU / 1GB por serviço, ajustar após baseline)

## Alternativas consideradas
- **Watchtower:** mais automático mas dispara deploy sem controle.
- **GH Actions SSH:** auditável mas exige chave SSH no secrets e scripts customizados.
- **Single container com Next proxiando API:** quebra isolamento e escala.

## Consequências
- Dois Dockerfiles multi-stage (um por app) em `apps/web/Dockerfile` e `apps/api/Dockerfile`.
- Stack YAML em `infra/docker/stack.prod.yml` versionado, aplicado via Portainer.
- Next precisa de `output: 'standalone'` no `next.config.js` para imagem enxuta.
- Nest precisa escutar em `0.0.0.0` (não `localhost`) dentro do container.
