# Agent — Spec-Driven Development (Sales Hub)

Documentação viva do projeto. Separada do `README.md` raiz para não poluir o app.

## Estrutura

- `constitution.md` — princípios não-negociáveis
- `plan.md` — plano atual (stack, arquitetura, fases)
- `tasks.md` — checklist executável com cronograma
- `spec.md` — especificação funcional (AS-IS + TO-BE)
- `adr/` — Architecture Decision Records (decisões imutáveis)
- `runbooks/` — procedimentos operacionais executáveis
- `contracts/` — convenções de contratos front↔back

## Fluxo

1. Decisão estrutural → vira ADR em `adr/`
2. Execução → tarefa em `tasks.md` com ID estável
3. Procedimento manual repetível → runbook em `runbooks/`

## Status atual

**Escopo travado:** MVP até 30/04/2026 (ver `plan.md` §Cronograma).
**Em execução:** T-SEC-00 (rotação de chaves Supabase).
