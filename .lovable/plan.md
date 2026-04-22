
## Correção proposta para o `link_comprovante`

### O que já está claro
O problema não é mais o upload.

Hoje o fluxo já prova isso:
1. o arquivo sobe no bucket;
2. a URL pública retorna;
3. o campo passa a mostrar “Ver arquivo”.

Ou seja: a URL está sendo gerada no frontend.

## Causa raiz encontrada
O ponto em que o dado se perde é na RPC `public.save_etapa_dados`, no tratamento dos grupos `multi_group`.

### Por quê isso acontece
O frontend envia pagamentos com a chave do grupo neste formato:

```text
__group_pagamento__
```

Isso vem do próprio `get_etapa_dados`, que monta o código assim:
```sql
'__group_' || v_origem || '__'
```

Só que a função `save_etapa_dados` tenta recuperar o nome da origem com esta lógica:

```sql
v_origem := substring(v_key from 9 for length(v_key) - 12);
```

Para `__group_pagamento__`, isso não devolve `pagamento` inteiro.  
Ela corta o nome da origem e a busca por metadata falha:

```text
entidade_tipo = 'pagamen' (ou equivalente truncado)
```

Quando isso falha:
- `SELECT ea.sql_expression ... WHERE ea.entidade_tipo = v_origem ...` não encontra nada;
- a função cai em `CONTINUE`;
- o bloco inteiro de pagamento é ignorado silenciosamente;
- a URL existe no payload, mas não chega ao `UPDATE` de `analytics.wons_pagamento.link_comprovante`.

### Em resumo
Eu consigo colocar a URL no estado local e no payload do frontend, mas hoje a função do banco está interpretando errado a chave do grupo e descartando justamente o bloco onde o `link_comprovante` deveria ser persistido.

## O que será ajustado

### 1) Corrigir a extração do nome do grupo na RPC
Atualizar `public.save_etapa_dados` para extrair corretamente `pagamento` de `__group_pagamento__`.

Objetivo:
```text
__group_pagamento__ -> pagamento
```

Esse é o ponto principal da falha.

### 2) Garantir erro explícito quando `link_comprovante` não for persistido
Hoje a função pode terminar “com sucesso” mesmo ignorando o grupo.

Vou reforçar a RPC para que:
- se vier `link_comprovante` preenchido no payload;
- e nenhum registro de pagamento for realmente atualizado;
- a função lance erro em vez de terminar silenciosamente.

Assim o app não vai mais mascarar o problema.

### 3) Não mostrar sucesso enquanto o comprovante não estiver salvo de verdade
Hoje o sucesso vem do `useSaveEtapaDados.onSuccess`, que exibe:

```text
Dados salvos com sucesso!
```

Isso acontece só porque a RPC não está falhando, mesmo sem atualizar o pagamento.

Vou ajustar o fluxo para:
- só mostrar sucesso quando o save terminar sem erro;
- e, no caso do comprovante, exigir confirmação real de persistência antes de considerar concluído.

### 4) Validar explicitamente o caminho da URL
Vou manter a checagem ponta a ponta deste caminho:

```text
upload() retorna URL
-> resolvedGroups[groupCode][idx].valores.link_comprovante recebe a URL
-> payload final inclui __group_pagamento__
-> save_etapa_dados entra no bloco correto de pagamento
-> UPDATE atinge analytics.wons_pagamento.link_comprovante
```

## Arquivos e pontos que entrarão na correção
- `supabase/migrations/...`
  - corrigir a lógica de parsing de `__group_pagamento__` dentro de `public.save_etapa_dados`
  - falhar explicitamente quando `link_comprovante` vier preenchido e não for persistido
- `src/hooks/useStatusFormulario.ts`
  - ajustar o comportamento de sucesso para não indicar salvamento válido quando a persistência do comprovante falhar
- revisão do fluxo em:
  - `src/components/shared/DynamicFormBuilder.tsx`

## Resultado esperado após a correção
```text
seleciona comprovante
-> upload retorna URL
-> payload inclui link_comprovante dentro de __group_pagamento__
-> save_etapa_dados reconhece corretamente o grupo pagamento
-> UPDATE roda em analytics.wons_pagamento.link_comprovante
-> só então a UI mostra sucesso
```

## Resposta direta à sua pergunta
O motivo de “simplesmente não conseguir colocar o link retornado” não é que a URL não exista.

Ela existe.

O problema é que, quando ela chega ao banco, a função responsável por salvar grupos dinâmicos está lendo errado a chave `__group_pagamento__` e por isso não entra no bloco que atualiza `wons_pagamento`. Então o valor fica disponível no frontend, mas é descartado antes do `UPDATE`.
