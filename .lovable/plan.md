

# Plano: Corrigir reuniao_status (id), drag-and-drop para ordem, e construtor de segmentação

## Resumo

Três correções/funcionalidades:
1. **reuniao_status usa `id` (bigint)** em vez de `chave` — corrigir RPCs, interfaces e UI
2. **Ordem via drag-and-drop** em vez de campo editável no modal — implementar reordenação com posição visível
3. **Construtor de condições para segmentos** — interface para montar regras baseadas em colunas de leads

---

## 1. Corrigir reuniao_status: `chave` → `id`

A tabela `analytics.reuniao_status` tem colunas `(id, label, ordem, created_at)` — sem `chave`.

### Migration SQL
- **Recriar RPCs**: `get_reuniao_statuses` retorna `(id, label, ordem)`, `upsert_reuniao_status` usa `p_id` em vez de `p_chave`, `delete_reuniao_status` usa `p_id` (bigint)

### Código
- **`useAdminCrud.ts`**: `ReuniaoStatus` interface muda para `{ id: number; label: string; ordem: number }`. Mutations usam `p_id` em vez de `p_chave`.
- **`AdminFunil.tsx`**: `ReuniaoStatusTab` remove referências a `chave`, usa `id` como key e para edição/exclusão. Modal remove campo "Chave".

---

## 2. Ordem via drag-and-drop (sem campo no modal)

### Abordagem
- Usar `@dnd-kit/core` + `@dnd-kit/sortable` para reordenação por arrastar nas tabelas de Lead Status e Reunião Status
- Cada linha mostra o número da posição (1, 2, 3...) na coluna esquerda com ícone de grip (⠿)
- Remover campo "Ordem" do modal de edição
- Ao soltar, chamar uma nova RPC `reorder_lead_statuses` / `reorder_reuniao_statuses` que recebe array de IDs na nova ordem

### Migration SQL
- Criar RPCs `reorder_lead_statuses(p_ids bigint[])` e `reorder_reuniao_statuses(p_ids bigint[])` que atualizam `ordem` baseado na posição no array

### Código
- **Instalar** `@dnd-kit/core` e `@dnd-kit/sortable`
- **`AdminFunil.tsx`**: Envolver tabelas com `DndContext` + `SortableContext`. Cada `TableRow` vira componente sortable. Coluna esquerda mostra número da posição + grip handle. Ao `onDragEnd`, reordena localmente e chama RPC.
- **`useAdminCrud.ts`**: Adicionar `reorderLeadStatuses` e `reorderReuniaoStatuses`

---

## 3. Construtor de segmentação funcional

A infraestrutura DB já existe: `segmentos` → `segmentos_grupos` → `segmentos_condicoes` → `entidade_atributo` + `entidade_atributo_operador`. Porém `entidade_atributo` está vazio.

### Migration SQL

**Seed de atributos de lead** na tabela `entidade_atributo` com os campos segmentáveis de `leads_formulario`:

| code | label | dado_tipo | sql_expression |
|------|-------|-----------|----------------|
| faturamento | Faturamento | text | lf.faturamento |
| possui100k | Possui 100k | boolean | lf.possui100k |
| source | Source | text | lf.source |
| campaign | Campanha | text | lf.campaign |
| step_submitted | Step Submitted | integer | lf.step_submitted |
| step_completed | Step Completed | integer | lf.step_completed |
| duplicado | Duplicado | boolean | lf.duplicado |

**Seed de operadores** em `entidade_atributo_operador` para cada atributo:
- text: `=`, `!=`, `contém`, `is_null`, `is_not_null`
- boolean: `=`, `is_null`, `is_not_null`
- integer: `=`, `!=`, `>`, `<`, `>=`, `<=`, `is_null`, `is_not_null`

**Criar RPCs**:
- `get_entidade_atributos(p_entidade_tipo text)` → retorna atributos + operadores
- `upsert_segmento_completo(p_id, p_nome, p_descricao, p_entidade_tipo, p_ativo, p_grupos jsonb)` → salva segmento + grupos + condições em transação
- `get_segmento_detalhes(p_id bigint)` → retorna segmento com grupos e condições

### Código — Novos componentes

**`src/components/configuracoes/SegmentoConditionBuilder.tsx`**:
- Interface visual para montar grupos de condições (AND dentro do grupo, OR entre grupos)
- Cada condição: Select de atributo → Select de operador (filtrado por tipo) → Input de valor (adaptado ao tipo: text, number, boolean, select)
- Botões "Adicionar condição" e "Adicionar grupo OR"
- Preview textual da regra montada

### Código — Modificações

**`AdminSegmentos.tsx`**:
- Modal de edição expandido para incluir o `SegmentoConditionBuilder`
- Ao abrir edição de segmento existente, buscar detalhes via `get_segmento_detalhes`
- Ao salvar, chamar `upsert_segmento_completo` com grupos/condições

**`useAdminCrud.ts`**:
- Adicionar hooks `useEntidadeAtributos(tipo)`, `useSegmentoDetalhes(id)`
- Adicionar mutation `upsertSegmentoCompleto`

**`useAdminData.ts`**:
- Adicionar interfaces `EntidadeAtributo`, `SegmentoGrupo`, `SegmentoCondicao`

---

## Arquivos a criar/modificar

| Arquivo | Ação |
|---------|------|
| Migration SQL | Recriar RPCs reuniao_status, criar reorder RPCs, seed entidade_atributo, criar RPCs segmento |
| `src/hooks/useAdminCrud.ts` | Corrigir ReuniaoStatus, adicionar reorder, adicionar segmento completo |
| `src/hooks/useAdminData.ts` | Novas interfaces e hooks para atributos/detalhes |
| `src/pages/AdminFunil.tsx` | Drag-and-drop com dnd-kit, remover ordem do modal, corrigir reunião para id |
| `src/pages/AdminSegmentos.tsx` | Integrar condition builder no modal |
| `src/components/configuracoes/SegmentoConditionBuilder.tsx` | Criar — construtor visual de condições |
| `package.json` | Instalar `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` |

