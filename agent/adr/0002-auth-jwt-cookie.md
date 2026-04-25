# ADR 0002 — Autenticação via JWT em cookie httpOnly

**Data:** 2026-04-24
**Status:** Aceito

## Contexto
App atual guarda sessão do Supabase em `localStorage`, vulnerável a XSS. Queremos controle total de emissão, refresh e revogação.

## Decisão
- **Supabase Auth** é usado **apenas como IdP** para Google OAuth (valida identidade do usuário).
- Após login, o **Nest emite JWT próprio** (access + refresh) assinado com chave da API.
- Tokens são entregues via **cookie httpOnly, Secure, SameSite=Lax** com domínio `.dash.metodo12p.com.br` (compartilhado entre web e api).
- Middleware do Next verifica cookie para proteger rotas; Nest valida com `JwtAuthGuard`.
- Refresh token rotativo, revogação por blacklist em Redis (fase pós-MVP).

## Alternativas consideradas
- Manter Supabase Auth puro: não resolve XSS (localStorage) e amarra à implementação deles.
- JWT em header Authorization: obriga JS a manipular token → vulnerável.
- Sessão stateful (Redis): mais simples de revogar mas exige Redis desde o dia 1.

## Consequências
- Precisamos gerir segredo do JWT (env `JWT_SECRET`).
- Logout simples = limpar cookie; revogação granular fica pra fase posterior.
- Cookie cross-subdomain resolve front+api sem CORS com credentials complicado.
