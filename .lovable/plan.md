
## Ajustes no módulo de vendas e no formulário dinâmico

### 1) Remover `valor` da venda e passar a usar soma dos pagamentos
**Objetivo:** `analytics.wons_novo.valor` deixa de ser fonte de verdade; o total da venda passa a ser derivado da soma dos registros de `analytics.wons_pagamento`.

**Banco / RPCs**
- Revisar a RPC de criação de venda (`insert_won_novo` encontrada nas migrations) para:
  - parar de exigir `p_valor` como input obrigatório;
  - criar o won sem depender da coluna `valor`;
  - calcular o total a partir de `p_pagamentos` quando necessário para regras internas.
- Revisar as RPCs/consultas que ainda leem `wons_novo.valor`, especialmente:
  - `get_won_detail`
  - listagens/kanban de vendas
  - métricas/relatórios que usem `wons.valor` ou `wons_novo.valor`
- Ajustar metadados em `analytics.entidade_atributo`, `status_formulario_campo` e demais referências para que o campo `valor` de `won` não apareça mais como atributo configurável, obrigatório, visível ou editável.
- Se a coluna física `analytics.wons_novo.valor` realmente tiver sido removida do schema, alinhar todas as RPCs ao novo schema. Se ainda existir mas ficou obsoleta, parar de usá-la nas queries e gravações.

**Frontend**
- Remover o campo “Valor total” de `src/components/vendas/CriarVendaModal.tsx`.
- Remover o estado `valorTotal`, validações ligadas a ele e o envio de `p_valor`.
- Exibir o valor da venda na UI sempre como:
  - soma dos pagamentos carregados por `useWonPagamentos`, ou
  - valor agregado retornado pela RPC já recalculado.
- Ajustar `VendaProfileView.tsx` para:
  - não permitir mais edição manual de `valor`;
  - trocar o card/header de “Valor” por “Total recebido”/“Valor da venda” derivado da soma dos pagamentos;
  - manter cashback e demais badges sem depender do campo antigo.
- Revisar `useWonDetail.ts` e consumidores para não assumir `won.valor` como campo editável.

### 2) Unificar a base de regras entre UI e salvamento do formulário dinâmico
**Problema atual identificado:** a UI usa `visivel`, `editavel`, `permissao_ver`, `permissao_editar`, mas a validação de obrigatórios (`validateEtapaPayload`, `getMissingRequiredFields`, `EntityRecordModal`) ainda usa regras parciais e pode divergir do backend.

**Ajuste proposto**
- Criar uma camada compartilhada de resolução de estado do campo, reaproveitada em:
  - `FieldRenderer.tsx`
  - `DynamicFormBuilder.tsx`
  - `EntityListRenderer.tsx`
  - `EntityRecordModal.tsx`
  - `dynamicFormBuilderUtils.ts`
  - `statusValidation.ts`
- Essa camada deve responder, por campo:
  - pode ver?
  - pode editar?
  - é obrigatório efetivo?
  - está faltando?
  - precisa aparecer como exceção por ser obrigatório pendente?
- Regra central:
  - a UI deve refletir exatamente a mesma base conceitual da validação/salvamento;
  - se não pode editar, o campo aparece como read-only;
  - se tentar salvar por fora, o backend continua sendo a camada final de bloqueio.

### 3) Exceção para campos obrigatórios sem permissão
**Nova regra pedida**
- Se um campo é obrigatório, mas o usuário não tem permissão de ver e nem de editar, ele deve mesmo assim aparecer no formulário como exceção.
- Esse campo deve ser exibido:
  - com a label original;
  - em modo somente leitura;
  - com indicação clara de que falta preenchimento;
  - com mensagem de que o usuário não tem permissão para editar.

**Implementação**
- Ajustar o renderer para não retornar `null` automaticamente quando `!canSee`, desde que:
  - o campo seja obrigatório;
  - esteja faltando;
  - e seja relevante para a etapa/status atual.
- Exibir um estado especial visual, por exemplo:
  - label em vermelho;
  - container com borda destrutiva suave;
  - valor “Pendente — sem permissão para editar”.
- Aplicar isso também no modal de campos pendentes (`MissingFieldsModal`) e nas validações de troca de status.

### 4) Dar mais destaque visual aos campos faltantes
**Objetivo:** pendências obrigatórias devem saltar mais aos olhos durante edição inline e em formulários normais.

**Direção visual**
- Manter o tema dark minimalista já usado no projeto.
- Destacar campos faltantes com uma combinação consistente:
  - label em vermelho/destructive;
  - asterisco mais evidente;
  - borda destrutiva;
  - fundo muito sutil em destructive/5 ou destructive/10;
  - texto auxiliar curto quando necessário.
- No modo `inline_edit`, além do lápis amarelo:
  - quando faltante, mostrar o valor-placeholder em vermelho;
  - trocar o ícone/estado visual para prioridade alta;
  - manter consistência com `computeFieldState`.

**Arquivos principais**
- `src/components/shared/FieldRenderer.tsx`
- `src/components/shared/EntityListRenderer.tsx`
- `src/components/shared/EntityRecordModal.tsx`
- `src/components/shared/DynamicFormBuilder.tsx`
- `src/components/shared/dynamicFormBuilderUtils.ts`
- `src/lib/statusValidation.ts`
- `src/components/shared/MissingFieldsModal.tsx`

### 5) Ajustar a detecção de campos faltantes para respeitar as novas regras
**Hoje**
- `getMissingRequiredFields` e `validateEtapaPayload` olham basicamente para `obrigatorio` + valor vazio.
- Isso não está totalmente sincronizado com permissão/visibilidade.

**Passará a fazer**
- considerar campos obrigatórios faltantes com base na mesma regra compartilhada;
- não esconder da checagem campos obrigatórios sem permissão;
- continuar respeitando exceções já existentes como `hide_on_create`;
- aplicar a mesma lógica em singles e `multi_group`.

### 6) Ajustes técnicos no banco que provavelmente serão necessários
Como o pedido mexe em fonte de verdade e metadados, a implementação deve incluir migration para:
- revisar/remover referências do atributo `valor` em `analytics.entidade_atributo` para `won`;
- revisar/remover referências correlatas em `analytics.status_formulario_campo`;
- ajustar RPCs que ainda inserem, atualizam ou selecionam `wons_novo.valor`;
- garantir que relatórios/listas passem a usar agregação de `wons_pagamento.valor`.

### 7) Validação e teste
Após implementar:
- testar criação de venda sem campo de valor total;
- confirmar que o total exibido bate com a soma dos pagamentos;
- testar troca de status com:
  - campo obrigatório editável;
  - campo obrigatório read-only;
  - campo obrigatório sem permissão de ver/editar;
- confirmar que o modal de pendências mostra esses casos corretamente;
- rodar lint e testes existentes;
- revisar visualmente o comportamento no preview.

### Resultado esperado
- Nova venda não pede mais “valor total”.
- O valor da venda passa a ser sempre a soma dos pagamentos.
- O campo `valor` deixa de existir como campo configurável/editável de `won`.
- UI e validação usam a mesma base de regra para visibilidade, edição e obrigatoriedade.
- Campos obrigatórios pendentes ficam mais visíveis.
- Campos obrigatórios sem permissão aparecem como exceção, em read-only, com aviso claro.