# Módulo: Reuniões

## Tabela principal
- `analytics.reunioes` — dados de reuniões (lead_id, sdr_id, closer_id, status_id, tipo_id, data_inicial_agendada, data_realizada, duracao, bant, resultado, etc.)

## RPCs
- `get_reunioes_list(...)` — listagem paginada com filtros
- `get_reunioes_kanban(...)` — dados para kanban por status
- `insert_reuniao_agendada(...)` — criar reunião agendada
- `insert_sdr_reuniao(...)` / `update_sdr_reuniao(...)` — reuniões realizadas
- `cancel_sdr_reuniao(p_id)` / `delete_sdr_reuniao(p_id)`

## Hooks
- `useReunioesPaginated()` — listagem paginada
- `useReunioesKanban()` — kanban
- `useReunioes()` — listagem simples
- `useReuniaoAgenda()` — agenda

## UI
- `src/pages/Reunioes.tsx` — página principal com toggle lista/kanban
- `src/components/reunioes/ReunioesKanbanView.tsx` — kanban
- `src/components/reunioes/CriarReuniaoModal.tsx` — criar reunião
- `src/components/reunioes/ReuniaoDetailModal.tsx` — detalhes
