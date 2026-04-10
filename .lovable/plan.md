

# Corrigir RPCs e Expandir Filtros + Drag-and-Drop no Kanban

## Problemas Identificados

1. **RPCs com tipos errados**: `sdr_id` agora é `bigint` (não mais `int`), e o source deve usar `source_tag` → `sources.tag` (não `source` → `sources.nutshell_id`)
2. **`get_leads_distinct_sources`** faz JOIN em `lf.source = s.nutshell_id` — precisa mudar para `lf.source_tag = s.tag`
3. **Filtros**: Atualmente single-select para SDR apenas. Precisa multi-select para **todos os usuários** + **times** separados
4. **Kanban**: Falta drag-and-drop para mudar status

## Alterações

### 1. Migration SQL — Corrigir RPCs e adicionar `update_lead_status`

**`get_leads_paginated`**:
- Source JOIN: `LEFT JOIN analytics.sources src ON src.tag = lf.source_tag` (era `src.nutshell_id = lf.source::int`)
- Remover casts `::int` de `sdr_id` (agora é `bigint`)
- Trocar `p_sdr_id int` por `p_sdr_ids bigint[]` e `p_time_ids bigint[]` (arrays para multi-select)
- Filtro de time: resolver membros via `analytics.time_membros` e unir com `p_sdr_ids`
- Retornar `lf.source_tag` ao invés de `lf.source` como identificador de source

**`get_leads_kanban`**: mesmas correções de tipo e source JOIN

**`get_leads_distinct_sources`**: mudar JOIN para `lf.source_tag = s.tag`, retornar `source_tag` como `source_id`

**Nova RPC `update_lead_status_id`**: aceita `p_lead_id bigint, p_status_id bigint` e atualiza `leads_formulario.status_id`

### 2. Frontend — Filtros multi-select com Users e Times

**`src/pages/Leads.tsx`**:
- State: `selectedUserIds: number[]`, `selectedTeamIds: number[]` (substituem `selectedSdrId`)
- Buscar todos os usuários (não apenas SDRs) e todos os times para os filtros
- Passar arrays para os hooks

**`src/components/leads/LeadsFilters.tsx`**:
- Substituir ComboFilter de SDR por dois filtros multi-select com checkboxes: "Usuários" e "Times"
- Cada filtro mostra contagem de selecionados no botão

**`src/hooks/useLeadsPaginated.ts`** e **`src/hooks/useLeadsKanban.ts`**:
- Trocar `sdrId?: number` por `sdrIds?: number[]` e `timeIds?: number[]`
- Passar arrays ao RPC

### 3. Kanban Drag-and-Drop

**`src/components/leads/LeadsKanbanView.tsx`**:
- Usar `@dnd-kit/core` (já instalado) com `DndContext`, `useDroppable` nas colunas, `useDraggable` nos cards
- On drop: chamar RPC `update_lead_status_id`, atualizar cache otimisticamente, invalidar queries
- `statusId: null` no drop target = remover status

### Arquivos modificados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/...sql` | Recriar RPCs com tipos corrigidos, arrays, e `update_lead_status_id` |
| `src/pages/Leads.tsx` | Multi-select state, buscar usuarios + times |
| `src/components/leads/LeadsFilters.tsx` | Multi-select checkboxes para Users e Times |
| `src/hooks/useLeadsPaginated.ts` | Passar arrays `sdrIds`/`timeIds` |
| `src/hooks/useLeadsKanban.ts` | Passar arrays `sdrIds`/`timeIds` |
| `src/components/leads/LeadsKanbanView.tsx` | dnd-kit drag-and-drop |

