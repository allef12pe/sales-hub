

## Diagnóstico exato dos 5 problemas

| # | Problema | Causa raiz |
|---|---|---|
| 1 | Erro `record "v_campo" is not assigned yet` ao subir comprovante | RPC `save_etapa_dados` declara `v_campo record` e tenta atribuição parcial (`v_campo.sql_expression`). Postgres não permite isso em record não-inicializado. |
| 2 | "Salvar" cobra `Pagamento 1: Link Comprovante` mesmo com `hide_on_create:true` | `DynamicFormBuilder.handleSave` valida todos os obrigatórios ignorando `render_config.hide_on_create`. |
| 3 | Confusão entre `link_comprovante` e `link_pagamento` | Os dois campos têm finalidades diferentes mas estão sendo renderizados de modo errado. **Mantém os dois.** Veja seção "Distinção" abaixo. |
| 4 | Modal de pagamento existente permite editar | Falta uma flag de metadado para travar edição de registros já criados. |
| 5 | Closer/SDR mostram "2" em readonly | `FieldRenderer.renderReadOnly` não trata `select_lookup` — cai no default e exibe ID cru. |

## Distinção entre os dois campos (mantidos)

| Campo | Propósito | UI | Editabilidade |
|---|---|---|---|
| `link_comprovante` | Upload manual de comprovante para o bucket. O usuário anexa um arquivo, é gravado em storage, e o link público vai pra essa coluna. | `file_upload` ("Anexar comprovante") | Editável (anexar/remover) |
| `link_pagamento` | Link gerado por API externa (ex: link de pagamento Asaas/Pagarme). Preenchido por integração, não pelo usuário. | Label readonly + botão **Copiar** | Não editável manualmente |

## Plano de execução

### A. Migração de banco (1 arquivo)

1. **Corrigir RPC `save_etapa_dados`** — substituir todas as 3 ocorrências de `v_campo record`/`v_attr record` por variáveis `text` simples (`v_sql_expr text`). Elimina o erro `"v_campo" is not assigned yet`.
2. **Manter `link_comprovante` e `link_pagamento` como atributos distintos** de `pagamento`:
   - `link_comprovante`: garantir `ui_control='file_upload'`, `render_config = {"bucket":"comprovantes","button_label":"Anexar comprovante","hide_on_create":true}`.
   - `link_pagamento`: garantir `ui_control='readonly_link'` (novo control), `editavel=false`, `render_config = {"display_mode":"copy_link","hide_on_create":true,"placeholder":"Aguardando geração do link..."}`.
3. **Tornar `link_comprovante` e `link_pagamento` não-obrigatórios** em `status_formulario_campo` para os 3 status de pagamento (são preenchidos depois).
4. **Adicionar ação `lock_edit`** em `entidade_lista_config.acoes` da entidade `pagamento`: `{"tipo":"lock_edit"}`. Sinaliza para o frontend abrir o modal de edição em modo somente leitura.

### B. Frontend

**`src/components/shared/FieldRenderer.tsx`**:
- Em `renderReadOnly` (linhas ~227), adicionar caso `select_lookup`: usar sub-componente `LookupReadOnlyValue` que chama `useLookupOptions(campo.entidade_atributo_id)` e exibe o `label` correspondente. Resolve "Closer 2" → "João Silva".
- Adicionar suporte ao novo `ui_control='readonly_link'`: renderiza label com link clicável + botão **Copiar** (ícone clipboard) usando `navigator.clipboard.writeText`. Quando vazio, mostra placeholder cinza ("Aguardando geração do link...").

**`src/components/shared/DynamicFormBuilder.tsx`**:
- Em `handleSave`, pular validação de campos com `render_config.hide_on_create === true` quando o registro é novo (`r.id == null`).
- No render do `EntityRecordModal`: passar `readOnly={modalRecordIdx !== null && grupo.lista_config?.acoes?.some(a => a.tipo === 'lock_edit')}`. Novo registro sempre editável; existente em readonly.

**`src/components/shared/EntityRecordModal.tsx`**:
- Aceitar prop `readOnly?: boolean`. Quando `true`:
  - Forçar `editavel: false` em todos os campos (cai no branch readonly do `FieldRenderer`).
  - Esconder botão "Salvar"; exibir apenas "Fechar".
- Manter filtro `hide_on_create` apenas na criação (já implementado).

## Como você usa via metadados

| Quero | Como |
|---|---|
| Travar edição ao reabrir um registro | `UPDATE analytics.entidade_lista_config SET acoes = acoes \|\| '[{"tipo":"lock_edit"}]'::jsonb WHERE entidade_origem='X';` |
| Esconder campo só na criação | `UPDATE analytics.entidade_atributo SET render_config = render_config \|\| '{"hide_on_create":true}'::jsonb WHERE code='X';` |
| Marcar campo como link readonly copiável | `UPDATE analytics.entidade_atributo SET ui_control='readonly_link', editavel=false, render_config = render_config \|\| '{"display_mode":"copy_link","placeholder":"Aguardando..."}'::jsonb WHERE code='X';` |
| Trocar texto do botão de upload | `UPDATE analytics.entidade_atributo SET render_config = render_config \|\| '{"button_label":"Anexar comprovante"}'::jsonb WHERE code='link_comprovante';` |

## Por que dessa vez resolve cada item

| Sintoma | Fix |
|---|---|
| `record "v_campo" not assigned` | RPC reescrita com variáveis `text`, sem atribuição parcial em record |
| Cobra link no salvar | `handleSave` ignora `hide_on_create=true` em registros novos |
| `link_comprovante` aparece como input texto no novo pagamento | `ui_control='file_upload'` + `hide_on_create:true` → não aparece na criação, só ao editar como botão "Anexar comprovante" |
| `link_pagamento` aparece como input editável | `ui_control='readonly_link'` + `editavel=false` → renderiza como label com botão Copiar |
| Modal permite editar pagamento existente | Ação `lock_edit` no `lista_config` → modal entra em readOnly |
| Closer/SDR como "2" | `renderReadOnly` resolve `select_lookup` via `useLookupOptions` e exibe nome |

## Arquivos alterados

| Arquivo | Mudança |
|---|---|
| `supabase/migrations/<novo>.sql` | Corrigir `save_etapa_dados`; configurar `link_comprovante` (file_upload) e `link_pagamento` (readonly_link) sem apagar nenhum; tornar ambos opcionais; `lock_edit` em pagamento |
| `src/components/shared/FieldRenderer.tsx` | `renderReadOnly` resolve `select_lookup`; suporte a `ui_control='readonly_link'` com botão Copiar |
| `src/components/shared/DynamicFormBuilder.tsx` | `handleSave` ignora `hide_on_create` em novos; passa `readOnly` ao modal de edição |
| `src/components/shared/EntityRecordModal.tsx` | Prop `readOnly` força readonly e esconde Salvar |

