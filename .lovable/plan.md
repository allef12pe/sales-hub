

# Reestruturação Completa da Página de Leads

## Resumo

Transformar a página de Leads de uma grid simples de cards em uma interface profissional com visualização Lista/Kanban, busca server-side, filtros dinâmicos, paginação real no banco, colunas configuráveis e carregamento infinito no Kanban.

## Contexto do Banco

- **25.094 leads** na tabela `analytics.leads_formulario`
- **2 lead_status** existentes (Qualificado, Novo lead) — coluna `status` (não `nome`)
- **Sources** mapeados via `analytics.sources` (nutshell_id → nome)
- **SDRs** = usuarios com role_id = 1 (~20 pessoas)
- RPC atual `get_leads_list` retorna max 200 leads sem paginação real

## Alterações Necessárias

### 1. Migration SQL — Nova RPC `get_leads_paginated`

Substituir a RPC atual por uma nova que suporte:
- **Paginação real**: parâmetros `p_limit` (25/50/100) e `p_offset`
- **Busca server-side**: `p_search` que busca em `nome`, `email`, `telefone`, `empresa`, `"leadNumber"::text`
- **Filtros**: `p_campaign`, `p_source`, `p_sdr_id`, `p_status_id`
- **Ordenação**: `p_sort_field` e `p_sort_dir`
- **Retorno do total**: via `count(*) OVER()` para paginação
- **Retorno do status_name**: JOIN com `lead_status`
- **Retorno do source_name**: JOIN com `sources`
- **Filtro de permissão**: baseado em `p_usuario_id` — se o usuário não é admin/supervisor/gerente, filtra apenas leads onde `sdr_id` ou `assignee_id` = usuario do caller

Nova RPC `get_leads_kanban` para o modo Kanban:
- Parâmetros: `p_status_id` (nullable para "sem status"), `p_limit` (10), `p_offset`, `p_search`, filtros
- Retorna leads agrupados por status com total por coluna

RPC auxiliar `get_lead_statuses_ordered`:
- Retorna todos os lead_status ordenados por `ordem` para montar as colunas do Kanban

### 2. Hook `useLeadsPaginated`

Novo hook que:
- Aceita todos os filtros + page/pageSize
- Usa `keepPreviousData` para transição suave entre páginas
- Retorna `{ data, total, isLoading, isFetching }`

### 3. Hook `useLeadsKanban`

Novo hook que:
- Mantém estado separado por coluna (status_id)
- Implementa infinite query (`useInfiniteQuery`) por coluna
- Carrega 10 leads por vez, `fetchNextPage` quando o usuário rola ao fundo

### 4. Hook `useLeadStatuses`

Busca os status ordenados para montar colunas do Kanban.

### 5. Hook `useLeadsColumnPreferences`

Persiste no `localStorage` a configuração de colunas visíveis e sua ordem para o modo Lista.

### 6. Componente `LeadsPage` (refatorar `src/pages/Leads.tsx`)

**Header fixo** com:
- Toggle Lista/Kanban (ícones LayoutList / Columns)
- Campo de busca (debounced 400ms) — busca server-side
- Filtros dinâmicos em Popover: Campanha, Source, SDR (combobox pesquisável). O filtro de SDR só aparece se o usuário tem permissão de ver leads de outros (admin/supervisor/gerente)
- Seletor de pageSize (25/50/100) no modo Lista

**Modo Lista** (`LeadsListView`):
- Tabela com colunas configuráveis: Lead #, Nome, Empresa, Telefone, Email, SDR, Status, Classificação, Campanha, Source, Criado em
- Dropdown de configuração de colunas (checkboxes + drag-and-drop para reordenar)
- Paginação real no rodapé (Anterior/Próximo + indicador "Mostrando X-Y de Z")
- Skeleton rows durante loading, indicador sutil de `isFetching` (barra de progresso fina no topo)

**Modo Kanban** (`LeadsKanbanView`):
- Colunas: uma por lead_status + "Sem Status" 
- Container horizontal com scroll
- Cada coluna: scroll vertical invisível (`scrollbar-hide`), max-height calculado
- Intersection Observer no último card de cada coluna para trigger `fetchNextPage`
- Spinner no fundo da coluna durante carregamento
- Cards compactos mostrando: nome, empresa, classificação badge, SDR, telefone, ações rápidas

### 7. Componente `ColumnConfigDropdown`

Dropdown com checkboxes para cada coluna + drag-and-drop (usando array state) para reordenação. Salva em localStorage via `useLeadsColumnPreferences`.

## Fluxo de Permissões

- `usePermissoes` já fornece `canViewLeads`
- Para filtro de SDR: se `isAdmin || canAdminister` → mostra filtro de SDR com todos os SDRs; caso contrário, esconde o filtro e a RPC filtra automaticamente pelo `sdr_id` do usuário logado

## Arquivos Criados/Modificados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/...sql` | Criar RPCs `get_leads_paginated`, `get_leads_kanban`, `get_lead_statuses_ordered` |
| `src/hooks/useLeadsPaginated.ts` | Novo |
| `src/hooks/useLeadsKanban.ts` | Novo |
| `src/hooks/useLeadStatuses.ts` | Novo |
| `src/hooks/useLeadsColumnPreferences.ts` | Novo |
| `src/pages/Leads.tsx` | Refatorar completamente |
| `src/components/leads/LeadsListView.tsx` | Novo |
| `src/components/leads/LeadsKanbanView.tsx` | Novo |
| `src/components/leads/LeadCard.tsx` | Novo (extraído) |
| `src/components/leads/LeadDetailModal.tsx` | Novo (extraído) |
| `src/components/leads/LeadsFilters.tsx` | Novo |
| `src/components/leads/ColumnConfigDropdown.tsx` | Novo |

## Detalhes Técnicos

- Debounce de busca: 400ms antes de disparar query
- Kanban infinite scroll: `IntersectionObserver` no sentinel div no fundo de cada coluna
- Colunas Kanban: `overflow-y-auto` com classe `scrollbar-hide` (CSS: `::-webkit-scrollbar { display: none }`)
- Persistência de colunas: `localStorage` key `leads-column-prefs` → `{ visible: string[], order: string[] }`
- Feedback visual: `isFetching` → Progress bar fina no topo; skeletons no carregamento inicial; spinner inline no Kanban

