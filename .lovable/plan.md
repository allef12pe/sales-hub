
## Diagnóstico do fluxo atual

### Como o salvamento acontece hoje
1. O usuário seleciona o comprovante no card de pagamento.
2. O arquivo fica em memória (`pendingUploads`) no frontend.
3. Ao clicar em **Salvar**, o `DynamicFormBuilder.handleSave()`:
   - percorre os arquivos pendentes;
   - envia cada arquivo para o bucket `comprovantes` via `useFileUpload.upload()`;
   - recebe a URL pública;
   - injeta essa URL em `resolvedGroups[groupCode][idx].valores[fieldCode]`.
4. Depois disso, o frontend monta o payload e chama a RPC:
   - `supabase.rpc("save_etapa_dados", { p_entidade_tipo, p_entity_id, p_dados })`
5. A RPC `public.save_etapa_dados` percorre o JSON e, para grupos multi (`__group_pagamento__`), tenta fazer:
   - `UPDATE analytics.wons_pagamento SET <coluna> = <valor> WHERE id = <id>`

### Onde está quebrando
O fluxo do Storage está funcionando. O problema acontece **depois** do upload, na persistência em banco.

Hoje existe uma inconsistência estrutural entre:
- **metadata dinâmica**: campo configurado como `link_comprovante`
- **tabela/RPC legada de leitura**: ainda usando `comprovante_url`

### Evidências encontradas
- O metadata do atributo de pagamento aponta para:
  - `pg.link_comprovante`
- A ação de upload do card também aponta para:
  - `campo = "link_comprovante"`
- Mas a RPC legada `public.get_won_pagamentos` ainda retorna:
  - `wp.comprovante_url`
- Não encontrei migration criando/renomeando a coluna física `analytics.wons_pagamento.link_comprovante`.
- Logo, quando `public.save_etapa_dados` tenta atualizar `link_comprovante`, ela tenta gravar numa coluna que aparenta **não existir fisicamente** em `analytics.wons_pagamento`.

## Motivo provável do bug

### Causa raiz
O sistema ficou em um estado híbrido:
- frontend + metadata nova usam `link_comprovante`
- parte legada da estrutura ainda usa `comprovante_url`

Resultado:
- o upload para o Storage devolve URL corretamente;
- o frontend coloca essa URL no payload corretamente;
- a RPC tenta persistir em `analytics.wons_pagamento.link_comprovante`;
- como a coluna física parece não existir, a gravação falha;
- por isso o comprovante sobe para o bucket, mas não persiste no banco.

## O que corrigir

### 1. Unificar o nome da coluna no banco
Padronizar definitivamente `analytics.wons_pagamento` para usar:
- `link_comprovante`

Se hoje a tabela ainda tiver `comprovante_url`, a migration deve:
- renomear `comprovante_url` para `link_comprovante`, ou
- criar `link_comprovante`, migrar dados e remover/deprecar `comprovante_url`

### 2. Atualizar as RPCs legadas de leitura
Ajustar `public.get_won_pagamentos` para retornar `link_comprovante` em vez de `comprovante_url`.

Também alinhar:
- `src/hooks/useWonPagamentos.ts`
- `src/components/vendas/VendaProfileView.tsx`

para consumir o mesmo nome de campo.

### 3. Garantir regra “null não salva”
No `save_etapa_dados`, manter a regra:
- se `link_comprovante` vier vazio (`''`) ou `null`, persistir `NULL`
- se vier URL válida, persistir a URL

Ou seja:
- nunca salvar string vazia;
- só salvar quando houver URL real retornada do Storage.

### 4. Melhorar rastreabilidade do erro
Hoje a RPC acumula erros em `v_errors`. A correção deve garantir que, se `link_comprovante` falhar:
- a mensagem deixe explícito que a coluna/target está inconsistente;
- fique fácil identificar se o problema é schema ou cast.

## Implementação proposta

### Banco
Criar uma migration para:
1. inspecionar/normalizar a coluna de `analytics.wons_pagamento`;
2. padronizar `link_comprovante`;
3. atualizar `public.get_won_pagamentos`;
4. validar que `public.save_etapa_dados` grava no nome correto.

### Frontend
Ajustar o consumo do retorno dos pagamentos:
- trocar `comprovante_url` por `link_comprovante` no hook e nas telas;
- manter o fluxo deferido do upload até o botão Salvar.

## Resultado esperado após a correção
1. Usuário seleciona comprovante
2. Clica em **Salvar**
3. Arquivo sobe para o Storage
4. URL retorna
5. URL entra no payload do grupo `pagamento`
6. `public.save_etapa_dados` persiste em `analytics.wons_pagamento.link_comprovante`
7. Ao recarregar, o comprovante aparece salvo no pagamento

## Arquivos e áreas que serão alterados
- `supabase/migrations/*` — normalização da coluna e RPC de leitura
- `src/hooks/useWonPagamentos.ts` — alinhar tipo retornado
- `src/components/vendas/VendaProfileView.tsx` — ler `link_comprovante`
- possivelmente revisão leve em `public.save_etapa_dados` para reforçar a regra de `NULL`

## Detalhe técnico
O ponto mais importante é este:

```text
metadata dinâmica -> pg.link_comprovante
RPC legada/read model -> wp.comprovante_url
tabela física -> provavelmente ainda comprovante_url
```

Esse desalinhamento explica exatamente o sintoma:
- Storage salva
- URL existe
- payload existe
- banco não persiste
