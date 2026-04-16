

# Formulário Dinâmico por Etapa/Status — Genérico

## Resumo
Sistema que configura quais campos aparecem em cada etapa/status de uma entidade (won, lead, reuniao). Usa o motor de metadados existente (`entidade_atributo`) como fonte dos campos disponíveis. Suporta campos cross-entidade (ex: atributos de lead/reunião visíveis no status de venda).

## Status: ✅ Implementado

## Banco de Dados

### Tabela `analytics.status_formulario_campo`
- Junction table: `entidade_tipo`, `status_id`, `entidade_atributo_id`, `ordem`, `obrigatorio`

### Coluna `etapa_dados` JSONB em `analytics.wons_novo`
- Armazena valores de campos sem coluna dedicada

### RPCs
- `get_status_formulario` — schema do form por status
- `get_etapa_dados` — valores atuais com resolução cross-entidade (won→lead, won→reuniao)
- `save_etapa_dados` — salva em coluna real ou etapa_dados JSONB
- `upsert_status_formulario` — admin configura campos por status
- `upsert_wons_status` / `delete_wons_status` / `reorder_wons_statuses` — CRUD completo de status de venda

## Frontend

### Hooks
- `useStatusFormulario.ts` — `useStatusFormularioCampos`, `useEtapaDados`, `useSaveEtapaDados`, `useUpsertStatusFormulario`, `useMultiEntidadeAtributos`
- `useAdminCrud.ts` — mutations de wons_status adicionadas

### Componentes
- `DynamicFormBuilder` — renderiza inputs por `dado_tipo`, genérico para modal ou view
- `StatusEditModal` (em AdminFunil) — modal unificado com nome + campos do formulário cross-entidade
- `GenericStatusTab` — tab reutilizável com drag-and-drop, edit, delete para todas as 3 entidades

### Integração
- `VendaProfileView` — tab "Etapa" usa `DynamicFormBuilder`
- `AdminFunil` — 3 tabs (Lead, Reunião, Venda) com CRUD completo e modal unificado
