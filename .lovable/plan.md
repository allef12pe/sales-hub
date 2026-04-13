# Plano: Camada Central de Autorização + Soft Delete — ✅ IMPLEMENTADO

## Status: Completo

### Migrações aplicadas:
1. **Fix `auth_get_usuario_id`** — Corrigida referência à tabela inexistente `auth_user_map`, agora usa `analytics.usuarios.auth_id` diretamente
2. **Migração consolidada** — Auth checks + soft delete + REVOKE/GRANT em ~30 RPCs

### O que foi implementado:

#### Auth Checks
- Todas as RPCs de mutação (insert, update, delete, upsert) agora verificam `auth_check_autenticacao()`, `auth_get_usuario_id()` e `auth_check_permissao()`
- RPCs de leitura de leads (`get_leads_kanban`, `get_leads_paginated`, `get_leads_list`) exigem permissão `lead.ver`
- RPCs de reuniões (`get_reunioes_list`, `get_reunioes_kanban`) exigem `reuniao.ver`
- RPCs admin exigem `admin.*`
- `get_sdr_individual_metrics` permite acesso aos próprios dados sem `dashboard.individual`
- RPCs de referência (statuses, times, roles, etc.) exigem apenas autenticação

#### Soft Delete
- `cancel_sdr_reuniao` criada — altera `status_id = 3` (Cancelada) ao invés de deletar
- `delete_closer_won` agora faz `UPDATE SET deletado = true`
- `delete_sdr_reuniao` (legado) agora faz `UPDATE SET deletado = true`
- `delete_usuario` mantido com soft delete existente
- Filtros `WHERE deletado IS NOT TRUE` adicionados nas RPCs de leitura de leads

#### Controle de Acesso
- REVOKE EXECUTE de `anon` e `public` em todas as RPCs protegidas
- GRANT EXECUTE apenas para `authenticated` e `service_role`

### Permissões de Dashboard Granulares
| Permissão | Escopo |
|---|---|
| `dashboard.marketing` | Custos, Meta Ads |
| `dashboard.atendimento` | Performance SDR |
| `dashboard.leads` | Funil e sumário |
| `dashboard.individual` | Métricas individuais (bypass para próprio usuário) |

### Frontend
- `usePermissoes.ts` já possui flags granulares: `canViewDashboardMarketing`, `canViewDashboardAtendimento`, `canViewDashboardLeads`, `canViewDashboardIndividual`
- Nenhuma chamada a `delete_sdr_reuniao` encontrada no frontend — sem mudanças necessárias
