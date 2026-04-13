# Módulo: Funil (Status)

## Tabelas
- `analytics.lead_statuses` — id, status, ordem
- `analytics.reuniao_statuses` — id, label, ordem

## RPCs
- `get_lead_statuses()` / `get_lead_statuses_ordered()`
- `upsert_lead_status(p_id, p_status, p_ordem)`
- `delete_lead_status(p_id)`
- `reorder_lead_statuses(p_ids)`
- `get_reuniao_statuses()`
- `upsert_reuniao_status(p_id, p_label, p_ordem)`
- `delete_reuniao_status(p_id)`
- `reorder_reuniao_statuses(p_ids)`

## Hooks
- `useLeadStatuses()` / `useReuniaoStatuses()` em `useAdminCrud.ts`
- Mutations em `useAdminMutations()`

## UI
- `src/pages/AdminFunil.tsx` — gerencia status de leads e reuniões com drag-and-drop
- Acesso: `/configuracoes/admin/funil`
