# Módulo: Times

## Tabela
- `analytics.times` — id, nome, nutshell_id

## Tabela de relacionamento
- `analytics.time_membros` — time_id, usuario_id

## RPCs
- `get_times_list()` → lista de times
- `get_time_membros()` → todos os pares time_id/usuario_id
- `upsert_time(p_id, p_nome, p_nutshell_id)` → cria/atualiza time, retorna id
- `delete_time(p_id)` → exclui time e membros
- `set_time_membros(p_time_id, p_usuario_ids)` → limpa e reinsere membros

## Hooks
- `useTimes()` — query key: `["times"]`
- `useTimeMembros()` — query key: `["time-membros"]`
- `useAdminMutations().upsertTime/deleteTime/setTimeMembros`

## UI
- `src/pages/AdminTimes.tsx` — CRUD completo com edição de membros e botão de permissões padrão
- Acesso: `/configuracoes/admin/times`

## Permissões padrão
- Armazenadas em `analytics.permissoes_padrao` com `entidade_tipo = 'time'`
- Gerenciadas via `DefaultPermissoesModal` com `entityType="time"`
