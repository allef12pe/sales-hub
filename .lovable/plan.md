

# Melhorias na Página de Leads: 4 Correções

## 1. Card Kanban arrastável inteiro (não apenas pelo grip)

Atualmente o `useDraggable` listeners/attributes está aplicado apenas no ícone `GripVertical`. A solução é mover `{...listeners} {...attributes}` para o `div` raiz do card, e tratar o click normalmente (o `PointerSensor` com `distance: 5` já diferencia click de drag).

**Arquivo**: `src/components/leads/LeadsKanbanView.tsx`
- No `DraggableCard`, aplicar `{...listeners} {...attributes}` no wrapper div ao invés do grip icon
- Remover o grip icon separado
- Manter `onClick={() => onDetail(lead)}` no `LeadCard` (só dispara se não houve drag)

## 2. Filtros dinâmicos baseados em atributos da entidade

Substituir os filtros fixos (Campanha, Source, Usuários, Times) por um sistema dinâmico que usa a tabela `analytics.entidade_atributo` já existente.

**Abordagem**:
- Botão "Adicionar Filtro" abre popover com a lista de atributos do tipo `lead` (buscados via RPC `get_entidade_atributos('lead')`)
- Ao selecionar um atributo, renderiza um input adequado ao `dado_tipo` (text → input, boolean → select true/false, numeric → input numérico, enum → select com opções)
- Filtros ativos aparecem como **tags/badges** com botão X para remover
- Manter Usuários e Times como filtros fixos separados (são filtros de permissão, não de atributo)

**Arquivos**:
- Novo: `src/components/leads/DynamicFilterBuilder.tsx` — componente de filtros dinâmicos com tags
- Editar: `src/pages/Leads.tsx` — integrar o novo builder, manter estado de filtros ativos
- Editar: `src/hooks/useLeadsPaginated.ts` e `useLeadsKanban.ts` — passar filtros dinâmicos às RPCs

**Migration SQL**: Atualizar RPCs `get_leads_paginated` e `get_leads_kanban` para aceitar um parâmetro `p_filters jsonb` (array de `{code, operador, valor}`) e montar cláusulas WHERE dinâmicas usando as `sql_expression` de `entidade_atributo`.

## 3. Faturamento como enum selecionável

Atualmente `faturamento` é `dado_tipo = 'text'` na `entidade_atributo`, o que gera um input de texto livre. Precisa ser tratado como enum com valores pré-definidos.

**Abordagem**:
- Criar uma nova tabela `analytics.entidade_atributo_opcao` (id, entidade_atributo_id, valor, label, ordem) para armazenar opções de enum
- Alterar o `dado_tipo` de `faturamento` para `'enum'` na `entidade_atributo`
- Seed com as opções reais de faturamento (ATÉ 50 MIL, 50 A 100MIL, 100 A 250 MIL, etc.)
- Atualizar RPC `get_entidade_atributos` para retornar as opções quando `dado_tipo = 'enum'`
- No `DynamicFilterBuilder` e `SegmentoConditionBuilder`: quando `dado_tipo = 'enum'`, renderizar Select com as opções ao invés de input texto

**Migration SQL**:
```sql
CREATE TABLE analytics.entidade_atributo_opcao (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entidade_atributo_id bigint REFERENCES analytics.entidade_atributo(id),
  valor text NOT NULL,
  label text NOT NULL,
  ordem int DEFAULT 0
);

UPDATE analytics.entidade_atributo SET dado_tipo = 'enum' WHERE code = 'faturamento';

INSERT INTO analytics.entidade_atributo_opcao (entidade_atributo_id, valor, label, ordem)
SELECT ea.id, v.valor, v.label, v.ordem
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES 
  ('ATE 50 MIL','Até 50 mil',1), ('50 A 100MIL','50 a 100 mil',2),
  ('100 A 250 MIL','100 a 250 mil',3), ('250 A 500 MIL','250 a 500 mil',4),
  ('500 MIL A 1 MILHAO','500 mil a 1 milhão',5), ('1 A 5 MILHOES','1 a 5 milhões',6),
  ('5 A 25 MILHOES','5 a 25 milhões',7), ('25 A 50 MILHOES','25 a 50 milhões',8),
  ('+50 MILHOES','+50 milhões',9)
) AS v(valor, label, ordem)
WHERE ea.code = 'faturamento';
```

- Adicionar operadores de enum: `=`, `!=`, `in`, `is null`, `is not null`

## 4. Colunas redimensionáveis no modo Lista

**Abordagem**: Usar o componente `react-resizable-panels` já disponível no projeto (`src/components/ui/resizable.tsx`) ou, mais simplesmente, implementar resize handles CSS nativos nas colunas da tabela.

**Implementação mais leve**: Adicionar um div resize handle em cada `<TableHead>` que permite arrastar para redimensionar a largura. Persistir larguras em `localStorage` junto com as preferências de colunas existentes.

**Arquivo**: `src/components/leads/LeadsListView.tsx`
- Adicionar state `columnWidths: Record<string, number>` 
- Cada `<TableHead>` recebe `style={{ width }}` e um handle de resize no canto direito
- Salvar widths no `useLeadsColumnPreferences` (extend `Prefs` com `widths: Record<string, number>`)

## Arquivos Modificados (resumo)

| Arquivo | Ação |
|---|---|
| `supabase/migrations/...sql` | Criar tabela `entidade_atributo_opcao`, atualizar faturamento para enum, atualizar RPCs com `p_filters jsonb` |
| `src/components/leads/LeadsKanbanView.tsx` | Drag do card inteiro |
| `src/components/leads/DynamicFilterBuilder.tsx` | Novo componente de filtros dinâmicos como tags |
| `src/components/leads/LeadsFilters.tsx` | Integrar filtros dinâmicos |
| `src/components/leads/LeadsListView.tsx` | Colunas redimensionáveis |
| `src/hooks/useLeadsColumnPreferences.ts` | Persistir larguras de colunas |
| `src/hooks/useLeadsPaginated.ts` | Passar `p_filters` |
| `src/hooks/useLeadsKanban.ts` | Passar `p_filters` |
| `src/pages/Leads.tsx` | Estado dos filtros dinâmicos |
| `src/components/configuracoes/SegmentoConditionBuilder.tsx` | Suporte a `dado_tipo = 'enum'` |

