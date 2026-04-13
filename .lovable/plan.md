# Plano Revisado: Camada Central de Autorização + Ajustes

## Ajustes solicitados

### 1. Permissões de dashboard granulares

Substituir a permissão genérica `dashboard.ver` por permissões específicas:


| Permissão               | Escopo                               | RPCs protegidas                                                                             |
| ----------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------- |
| `dashboard.marketing`   | Dados de custos, Meta Ads, campanhas | `get_custos_data`, `get_custos_by_date`                                                     |
| `dashboard.atendimento` | Métricas de atendimento SDR          | `get_atendimento_data`, `get_atendimento_reunioes_by_sdr`, `get_atendimento_contato_by_sdr` |
| `dashboard.leads`       | Sumário e funil de leads             | `get_leads_summary`, `get_leads_by_date`, `get_funnel_data`                                 |
| `dashboard.individual`  | Métricas individuais                 | `get_sdr_individual_metrics`                                                                |


Para `dashboard.individual`, a RPC verificará se o usuário está pedindo os próprios dados (`p_user_id = seu analytics_id`). Se sim, permite mesmo sem a permissão de dashboard completa. Se pedir dados de outro usuário, exige a permissão `dashboard.individual`.

No frontend, o `usePermissoes` será expandido com:

- `canViewDashboardMarketing`, `canViewDashboardAtendimento`, `canViewDashboardLeads`, `canViewDashboardIndividual`

Usuários sem permissão de dashboard completo mas com `dashboard.individual` verão apenas a tela com seus próprios dados via `get_sdr_individual_metrics`.

### 2. Cancelamento de reunião = soft delete

A RPC `delete_sdr_reuniao` será renomeada/substituída para fazer `UPDATE analytics.reunioes SET status = 'cancelada' WHERE id = p_id` em vez de `DELETE`. A permissão associada será `reuniao.cancelar`.

### 3. Soft delete universal

Todas as RPCs de "delete" que operam em tabelas com coluna `deletado` passam a fazer `UPDATE SET deletado = true` em vez de `DELETE FROM`. Tabelas identificadas:

- `analytics.usuarios` → já usa soft delete (ok)
- `analytics.reunioes` → usar mudança de status (item 2)
- `analytics.leads_formulario` → tem coluna `deletado`

Para tabelas sem coluna `deletado` o delete funcionará normal.  
As RPCs de leitura passam a filtrar `WHERE deletado = false`.

## Arquitetura de autorização (mantida do plano anterior)

```text
Chamada RPC
  │
  ├─ auth_check_autenticacao()   → service_role passa direto
  ├─ auth_get_usuario_id()       → mapeia auth.uid() → analytics.usuarios.id
  ├─ auth_check_permissao(perm)  → verifica na tabela de permissões / Admin bypassa
  │
  └─ Lógica de negócio executa
```

## Mapeamento RPC → Permissão (atualizado)


| RPC                                                              | Permissão                                     |
| ---------------------------------------------------------------- | --------------------------------------------- |
| `get_leads_kanban`, `get_leads_paginated`, `get_leads_list`      | `lead.ver`                                    |
| `get_reunioes_list`, `get_reunioes_kanban`                       | `reuniao.ver`                                 |
| `get_atendimento_data`, `get_atendimento_*`                      | `dashboard.atendimento`                       |
| `get_custos_data`, `get_custos_by_date`                          | `dashboard.marketing`                         |
| `get_leads_summary`, `get_leads_by_date`, `get_funnel_data`      | `dashboard.leads`                             |
| `get_sdr_individual_metrics`                                     | `dashboard.individual` (ou próprio usuário)   |
| `insert_sdr_reuniao`                                             | `reuniao.marcar`                              |
| `update_sdr_reuniao`                                             | `reuniao.editar`                              |
| `delete_sdr_reuniao` → renomear para `cancel_sdr_reuniao`        | `reuniao.cancelar` (soft: status='cancelada') |
| RPCs de admin (upsert/delete status, segmentos, times, usuarios) | `admin.*`                                     |
| `get_all_usuarios`, `get_times_list`, `get_roles_list`           | Só autenticação                               |
| `get_n8n_credentials`                                            | Só autenticação                               |
| `link_auth_user`, `get_user_permissions`                         | Sem check (bootstrap)                         |


## Migração única

1. Criar 3 helpers: `auth_check_autenticacao`, `auth_get_usuario_id`, `auth_check_permissao`
2. Adicionar coluna `deletado` nas tabelas que não possuem
3. Atualizar todas as RPCs de delete para soft delete
4. Renomear/recriar `delete_sdr_reuniao` → `cancel_sdr_reuniao` (UPDATE status)
5. Adicionar auth checks em todas as RPCs
6. REVOKE anon / GRANT authenticated + service_role em todas as RPCs
7. Atualizar RPCs de leitura para filtrar `WHERE deletado = false` nas tabelas afetadas

## Frontend


| Arquivo                      | Mudança                                                      |
| ---------------------------- | ------------------------------------------------------------ |
| `src/hooks/usePermissoes.ts` | Adicionar flags granulares de dashboard                      |
| `src/hooks/useAdminCrud.ts`  | Renomear chamada `delete_sdr_reuniao` → `cancel_sdr_reuniao` |
| Páginas de dashboard         | Usar `PermissionButton` / gates com permissões granulares    |
