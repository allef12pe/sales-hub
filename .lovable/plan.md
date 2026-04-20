
## Diagnóstico exato do que ainda está errado

| Item | Causa raiz confirmada |
|---|---|
| Erro `record "v_campo" is not assigned yet` continua | O frontend está chamando a RPC exposta em `public.save_etapa_dados`, e ela ainda contém `v_campo record` e `v_attr record` com atribuição parcial. A correção anterior foi aplicada em `analytics.save_etapa_dados`, mas essa não é a RPC efetivamente usada pelo app. |
| Closer / SDR continuam mostrando `2` | O renderer já tenta resolver lookup, mas a RPC usada pelo frontend é `public.get_lookup_options`, e ela filtra estritamente pelos metadados. No banco existe um WON com `closer_id = 2` e `sdr_id = 2`, porém o usuário `id=2` tem `role_id=3`, então ele não entra nos filtros de Closer/SDR e o frontend cai no fallback do ID cru. |
| Upload de comprovante segue inconsistente | O metadado da lista de `pagamento` ainda está com ação `upload` apontando para `link_pagamento`, quando o campo correto para upload manual é `link_comprovante`. |
| Campo de link gerado x comprovante ainda conflitam | `link_comprovante` e `link_pagamento` existem corretamente como campos distintos, mas os metadados ainda misturam comportamento de upload no campo readonly. |
| Há divergência entre RPCs duplicadas | Existem funções com o mesmo nome em `public` e `analytics` (`save_etapa_dados`, `get_status_formulario`). Isso criou um “split brain”: parte das correções foi feita no schema errado e o app segue usando versões antigas. |

## Evidências confirmadas no projeto

- Existem **duas** `save_etapa_dados`: `public` e `analytics`.
- A `public.save_etapa_dados` ainda tem:
  - `v_campo record`
  - `v_attr record`
  - `SELECT ... INTO v_campo.sql_expression`
- A configuração atual de `analytics.entidade_lista_config` para `pagamento` ainda está com:
  - `{"tipo":"upload","campo":"link_pagamento","label":"Anexar comprovante"}`
- Os metadados atuais dos campos mostram:
  - `link_comprovante` = `file_upload`
  - `link_pagamento` = `readonly_link`
- O WON real consultado tem:
  - `closer_id = 2`
  - `sdr_id = 2`
  - e o usuário `id = 2` é `role_id = 3`, por isso some do lookup filtrado.

## Plano de correção definitiva

### A. Banco de dados

1. **Corrigir a RPC certa: `public.save_etapa_dados`**
   - Reescrever a função `public.save_etapa_dados` eliminando totalmente `v_campo record` e `v_attr record`.
   - Trocar por variáveis `text` simples (`v_sql_expr`, `v_attr_sql`, etc.).
   - Manter compatibilidade com o payload atual do frontend para grupos (`__group_pagamento__`), já que `public.get_etapa_dados` ainda retorna esse código.
   - Garantir update/insert de `analytics.wons_pagamento.link_comprovante` sem estourar cast ou record não inicializado.

2. **Eliminar a divergência entre `public` e `analytics`**
   - Alinhar as funções duplicadas para não haver mais comportamento diferente por schema.
   - A forma mais segura é:
     - corrigir `public.save_etapa_dados` imediatamente;
     - alinhar ou substituir a versão `analytics` para evitar regressão futura.
   - Fazer o mesmo alinhamento para `get_status_formulario` se necessário, já que também existe duplicada.

3. **Corrigir o metadado da ação de upload do pagamento**
   - Atualizar `analytics.entidade_lista_config.acoes` de `pagamento`:
     - trocar `campo: "link_pagamento"` por `campo: "link_comprovante"`.
   - Manter `lock_edit`.
   - Resultado esperado:
     - card mostra botão “Anexar comprovante” gravando em `link_comprovante`;
     - `link_pagamento` continua somente leitura.

4. **Normalizar os metadados dos dois campos**
   - `link_comprovante`:
     - `ui_control = 'file_upload'`
     - `editavel = true`
     - `render_config` com `bucket`, `button_label`, `hide_on_create`
   - `link_pagamento`:
     - `ui_control = 'readonly_link'`
     - `editavel = false`
     - `render_config` com `placeholder`, `display_mode`, `hide_on_create`
     - remover metadados de upload herdados indevidamente (`bucket`, `accept`) para não confundir o renderer

5. **Corrigir a RPC de lookup para incluir o valor atual**
   - Evoluir `public.get_lookup_options` para aceitar opcionalmente `p_selected_value`.
   - A função deve retornar:
     - os itens filtrados normais
     - **mais o item atualmente selecionado**, mesmo se ele não passar no filtro atual
   - Isso resolve casos históricos como `closer_id=2` ou `sdr_id=2`.

### B. Frontend

1. **Atualizar o hook de lookup**
   - Em `src/hooks/useLookupOptions.ts`:
     - aceitar `selectedValue?: string | null`
     - incluir esse valor no `queryKey`
     - chamar a RPC com `p_selected_value`
   - Isso evita que o label suma quando o registro existente aponta para um usuário fora do filtro atual.

2. **Corrigir renderização readonly de lookup**
   - Em `src/components/shared/FieldRenderer.tsx`:
     - `LookupReadOnlyValue` deve chamar `useLookupOptions(campo.entidade_atributo_id, true, value)`;
     - `InlineEditField` também deve carregar options com o valor atual.
   - Se houver label resolvido, mostrar nome.
   - Se não houver, manter fallback explícito, mas isso deve deixar de acontecer nos casos atuais.

3. **Manter `link_pagamento` como readonly real**
   - Preservar `readonly_link` com link copiável e sem edição manual.
   - Não renderizar como input em nenhum modo.

4. **Fazer o upload do card obedecer o metadado correto**
   - Em `EntityListRenderer`, o botão lateral de upload continuará funcionando via metadata, mas passará a gravar no campo certo após ajuste da ação para `link_comprovante`.
   - O `renderConfig` usado no `FileUploadField` deve vir do próprio `link_comprovante`.

5. **Validar fluxo de modal readonly**
   - Manter `lock_edit` abrindo pagamento existente em modo somente leitura.
   - Novo pagamento continua editável apenas na criação.
   - `hide_on_create` continua escondendo `link_comprovante` e `link_pagamento` na criação.

## Testes que vou executar quando você aprovar

1. **Teste de banco**
   - Confirmar por leitura que `public.save_etapa_dados` não contém mais `v_campo record`.
   - Confirmar que `entidade_lista_config` de `pagamento` aponta upload para `link_comprovante`.

2. **Teste funcional do comprovante**
   - Criar um novo pagamento.
   - Confirmar que no formulário de criação:
     - `link_comprovante` não aparece
     - `link_pagamento` não aparece
   - Após criar:
     - usar “Anexar comprovante” no card
     - verificar ausência do erro `v_campo`
     - confirmar persistência do valor em `analytics.wons_pagamento.link_comprovante`

3. **Teste do link gerado**
   - Popular `link_pagamento` em um registro existente
   - abrir o modal
   - validar render como label readonly com copiar, sem input editável

4. **Teste de labels**
   - Abrir um WON com `closer_id = 2`, `sdr_id = 2`, `produto_id = 2`
   - validar exibição por nome:
     - `José Leandro`
     - nome correto do SDR
     - `12P BLACK`
   - garantir que não aparece mais o número cru

5. **Teste end-to-end**
   - revisar todo o fluxo de pagamento do começo ao fim no preview:
     - criar
     - abrir modal readonly
     - anexar comprovante
     - salvar sem erro
     - reabrir e confirmar persistência visual e no banco

## Arquivos que serão alterados

| Arquivo | Alteração |
|---|---|
| `supabase/migrations/<novo>.sql` | Corrigir `public.save_etapa_dados`; alinhar duplicatas; ajustar `public.get_lookup_options`; corrigir metadata de `pagamento` |
| `src/hooks/useLookupOptions.ts` | Suportar `selectedValue` e repassar para a RPC |
| `src/components/shared/FieldRenderer.tsx` | Resolver label de lookup readonly/editável usando o valor atual; manter `readonly_link` correto |
| `src/components/shared/EntityListRenderer.tsx` | Continuar obedecendo metadata de upload, agora apontando para `link_comprovante` |
| `src/hooks/useStatusFormulario.ts` | Se necessário, ampliar o tipo `UiControl` para incluir `readonly_link` formalmente |

## Resultado esperado

- O erro `record "v_campo" is not assigned yet` desaparece de vez.
- O upload grava em `link_comprovante`.
- `link_pagamento` permanece readonly e copiável.
- Closer, SDR e Produto passam a mostrar nome em vez de ID.
- O comportamento volta a ser 100% guiado por metadados, sem conflito entre schemas ou RPCs duplicadas.
