

# Formulário Dinâmico por Etapa/Status — Genérico

## Resumo
Sistema que configura quais campos aparecem em cada etapa/status de uma entidade (won, lead, reuniao). Usa o motor de metadados existente (`entidade_atributo`) como fonte dos campos disponíveis. Suporta campos cross-entidade (ex: atributos de lead_perfil/cliente/pagamento visíveis no status de venda).

## Status: ✅ Implementado (com cross-entidade)

## Banco de Dados

### Tabela `analytics.status_formulario_campo`
- Junction table: `entidade_tipo`, `status_id`, `entidade_atributo_id`, `ordem`, `obrigatorio`

### Coluna `etapa_dados` JSONB em `analytics.wons_novo`
- Armazena valores de campos sem coluna dedicada

### Entidades registradas em `analytics.entidade_tipo`
- `lead`, `reuniao`, `won` (originais)
- `lead_perfil`, `cliente`, `pagamento` (cross-entidade)

### Atributos em `analytics.entidade_atributo`
- 20 atributos de `lead_perfil` (BANT, personalidade, motivação, etc.)
- 18 atributos de `cliente` (CNPJ, CPF, endereço, etc.)
- 8 atributos de `pagamento` (comprovante, validado, pago, etc.)

### RPCs
- `get_status_formulario` — schema do form por status, retorna `entidade_origem`
- `get_etapa_dados` — valores atuais com resolução cross-entidade via `sql_expression`
- `save_etapa_dados` — salva na tabela correta via `sql_expression` (lead_perfil, cliente, pagamento, etc.)
- `upsert_status_formulario` — admin configura campos por status
- `upsert_wons_status` / `delete_wons_status` / `reorder_wons_statuses` — CRUD completo de status de venda

## Frontend

### Hooks
- `useStatusFormulario.ts` — `useStatusFormularioCampos`, `useEtapaDados`, `useSaveEtapaDados`, `useUpsertStatusFormulario`, `useMultiEntidadeAtributos`
- `useAdminCrud.ts` — mutations de wons_status

### Componentes
- `DynamicFormBuilder` — renderiza inputs por `dado_tipo`, agrupa por `entidade_origem`
- `StatusEditModal` (em AdminFunil) — modal unificado com nome + campos do formulário cross-entidade
- `GenericStatusTab` — tab reutilizável com drag-and-drop, edit, delete para todas as 3 entidades

### Validação de campos obrigatórios
- `src/lib/statusValidation.ts` — helpers `getRequiredStatusFields`, `getMissingRequiredFields`, `buildMissingFieldsMessage`
- Aplicado em: `LeadProfileView` (select de status), `VendaProfileView` (próxima etapa + click em status), `LeadsKanbanView` (drag-and-drop), `VendasKanbanView` (drag-and-drop)

### Integração
- `VendaProfileView` — tab "Etapa" usa `DynamicFormBuilder`
- `AdminFunil` — 3 tabs (Lead, Reunião, Venda) com CRUD completo e modal unificado
  - Lead: `['lead', 'lead_perfil', 'cliente']`
  - Reunião: `['reuniao', 'lead', 'lead_perfil']`
  - Venda: `['won', 'lead', 'lead_perfil', 'cliente', 'pagamento', 'reuniao']`
