

# Correções: Filtros Dinâmicos Unificados + Lista de Leads

## Causa raiz dos filtros vazios

A RPC `get_entidade_atributos` faz JOIN com `analytics.entidade_atributo_operacao` (tabela inexistente). O nome correto é `analytics.entidade_atributo_operador`. Por isso retorna `[]` e nenhum atributo aparece no select.

Além disso, faltam atributos importantes na tabela `entidade_atributo`: `nome`, `email`, `telefone`, `empresa`, `created_at`. Estes precisam ser inseridos com seus operadores para que o filtro dinâmico cubra todos os campos relevantes.

## Mudanças

### 1. Migration SQL

**a) Corrigir RPC `get_entidade_atributos`**: trocar `entidade_atributo_operacao` por `entidade_atributo_operador`.

**b) Inserir atributos faltantes** na `entidade_atributo` + seus operadores:

| code | label | dado_tipo | sql_expression |
|---|---|---|---|
| nome | Nome | text | lf.nome |
| email | Email | text | lf.email |
| telefone | Telefone | text | lf.telefone |
| empresa | Empresa | text | lf.empresa |
| created_at | Criado em | timestamptz | lf.created_at |
| status_id | Status | numeric | lf.status_id |
| sdr_id | SDR | numeric | lf.sdr_id |

Operadores para text: `=`, `!=`, `ilike`, `is null`, `is not null`
Operadores para timestamptz: `=`, `!=`, `>`, `<`, `>=`, `<=`, `is null`, `is not null`
Operadores para numeric: `=`, `!=`, `>`, `<`, `>=`, `<=`

### 2. Remover `LeadsFilters` e unificar tudo no `DynamicFilterBuilder`

**`src/pages/Leads.tsx`**:
- Remover import e uso de `<LeadsFilters>`.
- Remover states: `selectedCampaign`, `selectedSource`, `selectedUserIds`, `selectedTeamIds`.
- Remover queries de `campaigns` e `sources`.
- Tudo passa pelo `dynamicFilters` array.

**`src/hooks/useLeadsPaginated.ts`** e **`src/hooks/useLeadsKanban.ts`**:
- Recebem apenas `filters: DynamicFilter[]`.
- Extrair filtros especiais (campaign, source, sdr_id, time_id) do array antes de enviar à RPC — ou simplesmente passar tudo via `p_filters` jsonb (já suportado pela RPC com filtro dinâmico).
- Remover parâmetros separados `p_campaign`, `p_source`, `p_sdr_ids`, `p_time_ids` — tudo vai via `p_filters`.

### 3. Fix Select dentro do Popover no `DynamicFilterBuilder`

Adicionar `portal={false}` nos `<SelectContent>` para renderizar inline dentro do Popover em vez de criar portal separado que conflita com foco.

### 4. `LeadsListView.tsx` — Header fixo + separadores + resize independente

**Header fixo**: Separar a tabela em duas `<table>`: uma para o header (fixa) e outra para o body (overflow-auto). Ambas usam `tableLayout: "fixed"` com mesmas larguras.

**Separadores**: Adicionar `border-r border-border/40` ao `ResizableHeader`.

**Resize independente**: Aplicar `style={{ width, minWidth, maxWidth }}` nos `<TableCell>` também, para que redimensionar uma coluna não afete as demais (com `tableLayout: fixed`, cada coluna respeita seu width explícito).

## Arquivos modificados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/...sql` | Fix nome tabela na RPC + inserir atributos faltantes com operadores |
| `src/components/leads/DynamicFilterBuilder.tsx` | Fix `portal={false}` nos SelectContent |
| `src/pages/Leads.tsx` | Remover `LeadsFilters`, states antigos, queries de campaigns/sources. Unificar via `DynamicFilterBuilder` |
| `src/hooks/useLeadsPaginated.ts` | Simplificar para receber apenas `filters[]` |
| `src/hooks/useLeadsKanban.ts` | Idem |
| `src/components/leads/LeadsListView.tsx` | Header fixo (duas tables), border separadores, resize independente com width em cells |
| `src/components/leads/LeadsFilters.tsx` | Pode ser deletado |

