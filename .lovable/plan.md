

## Diagnóstico real

| # | Problema | Causa raiz |
|---|---|---|
| 1 | Link do comprovante não persiste | O upload chama `onChange` que **só toca o state local** do `EntityListRenderer`. Para persistir, o usuário precisa clicar **Salvar** do form. O RPC `save_etapa_dados` está correto (testado o caminho). Mas o usuário provavelmente está fechando antes de salvar, ou clicando "Salvar" e algum cast quebra. Para garantir, o frontend vai (a) marcar visualmente o registro como sujo, (b) o botão Salvar do form principal será o único caminho — sem mudança de fluxo, mas adicionar **`toast` mostrando erro detalhado** retornado pelo RPC (hoje o `onError` mostra apenas "Erro ao salvar"). |
| 2 | Campos não estão em "edit inline" no form | Apenas 4 atributos têm `display_mode:inline_edit` (`forma_pagamento`, `parcelas`, `valor_pagamento`, `closer_id`, `data_won`). Os campos de `lead_perfil`, `cliente`, `contrato` etc. ainda usam input direto. |
| 3 | Sem badge de status do link no pagamento | A coluna `link_gerado` (enum `status_processamento`: `pendente/processando/sucesso/erro/nao solicitado`) não está mapeada como `entidade_atributo` em `pagamento`. Sem atributo, não vai pra `campos_resumo` nem pra `badges`. |
| 4 | Card de pagamento não abre modal ao clicar | `CardCollectionItem` em `EntityListRenderer` não tem handler de click; só botões de upload/delete. |
| 5 | "Novo pagamento" cria linha em branco no form | `addGroupRecord` no `DynamicFormBuilder` faz `push({id:null, valores:{}})`. Não há modal de criação. |
| 6 | Visual do inline edit errado | Hoje renderiza com **moldura** (`border rounded-md px-3`), botão de lápis no **final da div** (justify-between), sem cor amarela. Deveria ser texto puro + lápis amarelo logo ao lado. |

## Plano de execução

### A. Migration (1 arquivo)

1. **Cadastrar `link_gerado` como atributo de `pagamento`** em `analytics.entidade_atributo`:
   - `code='link_gerado'`, `dado_tipo='enum'`, `ui_control='select_static'`, `sql_expression='pg.link_gerado'`, `cardinalidade='multi'`, `editavel=false`, `visivel=true`.
   - Inserir as 5 opções em `analytics.entidade_atributo_opcao` (`pendente`, `sucesso`, `erro`, `processando`, `nao solicitado`) com labels amigáveis ("Pendente", "Gerado", "Erro", "Processando", "Não solicitado").
   - Inserir em `status_formulario_campo` para o status do form de pagamento.
2. **Atualizar `entidade_lista_config` de `pagamento`**:
   - `badges` ganha entradas para `link_gerado`: `{campo:link_gerado, valor:sucesso, label:"Comprovante gerado", variant:success}`, `{valor:pendente, label:"Pendente", variant:secondary}`, `{valor:erro, label:"Erro", variant:destructive}`. **Não incluir `nao solicitado`** → comportamento "se não for, nem aparece".
   - Manter o badge `Sinal` que já existe (só aparece se `sinal=true`).
3. **Aplicar `display_mode:inline_edit` em massa** via update em `entidade_atributo` para `lead_perfil`, `cliente`, `contrato`, e demais campos restantes de `won` e `pagamento` (exceto `boolean`, `file_upload` e `link_gerado` que é readonly).

### B. Frontend

**`src/components/shared/FieldRenderer.tsx`** — Reformular `InlineEditField`:
- Remover a moldura: `text-sm` puro, sem `border` nem `rounded-md` nem `px-3`.
- Botão de lápis ao lado **direito imediatamente colado ao texto** (não `justify-between`).
- Cor amarela do lápis: `text-yellow-500 hover:text-yellow-400`, sempre visível (sem `opacity-0`).
- Ao editar, manter input + botões salvar/cancelar inline (mantém moldura só no modo edição).

**`src/components/shared/EntityListRenderer.tsx`**:
- Tornar o card inteiro clicável → abre novo `PagamentoDetailModal` (componente novo) com **todos os campos** do pagamento em modo form completo.
- O ícone de lixeira e botão de upload param a propagação (`onClick={(e)=>e.stopPropagation()}`).

**`src/components/shared/DynamicFormBuilder.tsx`**:
- Quando o usuário clica "Novo pagamento" (= `onAdd`), em vez de criar linha em branco, **abrir modal vazio** com os campos do pagamento. Ao salvar no modal, persistir via `useSaveEtapaDados` com payload `{ "__group_pagamento__": [{id:null, valores: {...}}, ...registrosExistentes] }`.
- Tornar o `onError` do `useSaveEtapaDados` mostrar `error.message` para debugar persistência: `toast.error(\`Erro: ${error.message}\`)`.

**Novo componente `src/components/shared/EntityRecordModal.tsx`**:
- Genérico, recebe `grupo: EtapaDadosCampo`, `registro: MultiGroupRegistro | null` (null = novo), `onSave(valores)`, `onClose`.
- Renderiza um `Dialog` shadcn com todos os `grupo.campos` usando `FieldRenderer` em modo `form` (não inline).
- Reutilizado tanto no "Novo pagamento" quanto no "abrir card existente".

## Como você usa via metadados (resposta para o item 3)

### Adicionar/alterar badges de uma entidade

Cada badge é um objeto JSON em `analytics.entidade_lista_config.badges`. **Aparece quando `valores[campo] === valor`**, senão fica oculto.

```sql
-- Exemplo: trocar variant ou label
UPDATE analytics.entidade_lista_config
SET badges = '[
  {"campo":"sinal","valor":"true","label":"Sinal","variant":"secondary"},
  {"campo":"link_gerado","valor":"sucesso","label":"Comprovante gerado","variant":"success"},
  {"campo":"link_gerado","valor":"pendente","label":"Aguardando","variant":"secondary"},
  {"campo":"link_gerado","valor":"erro","label":"Erro","variant":"destructive"},
  {"campo":"pago","valor":"true","label":"Pago","variant":"success"},
  {"campo":"validado","valor":"true","label":"Validado","variant":"outline"}
]'::jsonb
WHERE entidade_origem='pagamento';
```

| Quero | Como |
|---|---|
| Badge novo | Adicione objeto ao array `badges` |
| Badge condicional simples ("se sinal=true") | `{"campo":"sinal","valor":"true",...}` |
| Badge não aparecer | Não inclua a regra para aquele valor |
| Variantes disponíveis | `default`, `secondary`, `success`, `destructive`, `outline` |

### Alternar campo entre inline-edit e input direto

```sql
-- Ativar inline edit
UPDATE analytics.entidade_atributo
SET render_config = COALESCE(render_config,'{}'::jsonb) || '{"display_mode":"inline_edit"}'::jsonb
WHERE entidade_tipo='X' AND code='Y';

-- Voltar para input direto
UPDATE analytics.entidade_atributo
SET render_config = render_config - 'display_mode'
WHERE entidade_tipo='X' AND code='Y';
```

## Arquivos alterados

| Arquivo | Mudança |
|---|---|
| `supabase/migrations/<novo>.sql` | Insert de `link_gerado` em `entidade_atributo` + `entidade_atributo_opcao` + `status_formulario_campo`; update de `badges` em `entidade_lista_config`; update em massa de `display_mode:inline_edit` para campos de `lead_perfil`, `cliente`, `contrato`, e remanescentes de `won`/`pagamento`. |
| `src/components/shared/FieldRenderer.tsx` | Reformular `InlineEditField`: sem moldura, lápis amarelo colado ao texto. |
| `src/components/shared/EntityListRenderer.tsx` | Card clicável → abre `EntityRecordModal`; `stopPropagation` nos botões internos. |
| `src/components/shared/DynamicFormBuilder.tsx` | "Novo pagamento" abre `EntityRecordModal` em vez de criar linha vazia. `onError` mostra `error.message` real. |
| `src/components/shared/EntityRecordModal.tsx` (novo) | Modal genérico para criar/editar registro de qualquer multi_group. |
| `src/hooks/useStatusFormulario.ts` | Sem mudança estrutural. |

## Por que dessa vez resolve o link do comprovante

Hoje você anexa, **vê o "Ver arquivo" no card**, mas pode estar fechando o modal de detalhe sem clicar no Salvar do form principal. Com:
- `EntityRecordModal` para edição, **o salvar do modal já dispara `save_etapa_dados`** localizado naquele registro;
- `onError` mostrando `error.message` real — se ainda houver falha de cast no banco, você verá o motivo exato.

