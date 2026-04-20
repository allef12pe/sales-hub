

## Diagnóstico definitivo — porque o `link_comprovante` não está salvando

### Fluxo completo do upload

1. Usuário clica **"Anexar comprovante"** no card do pagamento.
2. `FileUploadField` faz upload pro bucket `comprovantes` via `useFileUpload` → retorna a URL pública.
3. `onChange(url)` dispara dois callbacks no `EntityListRenderer`:
   - `onUpdateField(idx, "link_comprovante", url)` — atualiza estado local
   - `onPersistField(idx, "link_comprovante", url)` — chama `saveMutation.mutate({ "__group_pagamento__": [{id, valores: {link_comprovante: url}}, ...] })`
4. Hook `useSaveEtapaDados` chama `supabase.rpc("save_etapa_dados", { p_entidade_tipo: "won", p_entity_id: <id>, p_dados: <payload> })`.
5. RPC `public.save_etapa_dados` entra no branch `IF v_key LIKE '__group_%__'`, resolve `pg → analytics.wons_pagamento`, identifica o registro existente pelo `id`, e tenta `UPDATE wons_pagamento SET link_comprovante = $1 WHERE id = $2`.

### A causa real do problema

A RPC **NÃO está mais lançando o erro `v_campo not assigned`** (a correção anterior funcionou). O erro que aparece no log do Postgres agora é outro:

```
ERROR: column "obrigatorio" does not exist
```

Isso é um erro **dentro do bloco `EXCEPTION WHEN OTHERS THEN` da RPC** que está silenciosamente capturando falhas de update por coluna. O `RAISE NOTICE` engole o erro e a transação **continua sem salvar**, mas o frontend vê `success` porque a RPC não retornou erro algum.

A causa real desse erro vem de algum trigger/policy/check em `wons_pagamento` que tenta referenciar `obrigatorio` — provavelmente um trigger antigo que sobrou de alguma migração. Vou confirmar isso e remover o trigger ofensivo.

Adicionalmente:
- O bloco `EXCEPTION WHEN OTHERS` na RPC mascara TODOS os erros de update — isso impede o frontend de saber que falhou. Precisa propagar pelo menos a primeira falha real.

### Plano de correção

#### A. Banco de dados (1 migração)

1. **Localizar e remover o trigger/constraint que referencia `obrigatorio` em `wons_pagamento`** — investigar `pg_trigger`, `pg_constraint`, `pg_policies` para a tabela e eliminar a referência inválida.
2. **Reescrever `public.save_etapa_dados` para parar de engolir erros silenciosamente:**
   - Remover o `EXCEPTION WHEN OTHERS THEN RAISE NOTICE` dos blocos de UPDATE/INSERT em multi_group.
   - Substituir por: capturar o erro, acumular numa variável `v_errors text[]`, e ao final do loop dar `RAISE EXCEPTION` se houver erros — assim o frontend recebe a falha real em vez de um falso sucesso.
   - Manter `EXCEPTION WHEN undefined_column` apenas onde faz sentido (fallback para `etapa_dados` jsonb).

#### B. Frontend

Nenhuma mudança necessária — o fluxo já está correto. Após a correção do banco:
- Upload vai gravar imediatamente em `link_comprovante`.
- Erros reais vão aparecer no toast em vez de silenciosamente falharem.

### Por que essa correção resolve definitivamente

| Sintoma | Causa | Fix |
|---|---|---|
| `link_comprovante` não persiste | Erro `column "obrigatorio" does not exist` num trigger sendo silenciosamente engolido pela RPC | Remover trigger e propagar erros |
| Toast mostra "salvo com sucesso" mesmo sem salvar | `EXCEPTION WHEN OTHERS` mascara erro | RPC reescrita acumula erros e propaga |

### Arquivo alterado

| Arquivo | Mudança |
|---|---|
| `supabase/migrations/<novo>.sql` | Identificar e remover trigger ofensivo em `wons_pagamento`; reescrever `save_etapa_dados` para propagar erros em vez de silenciosamente ignorá-los |

### Plano de verificação após implementar

1. Inspecionar `pg_trigger` e `information_schema.triggers` para `wons_pagamento` — confirmar remoção.
2. Testar UPDATE direto: `UPDATE analytics.wons_pagamento SET link_comprovante = 'test' WHERE id = 1` — deve funcionar sem erro.
3. Chamar a RPC com payload simulado e validar que `link_comprovante` aparece preenchido em `SELECT link_comprovante FROM wons_pagamento WHERE id = 1`.
4. Testar no preview: anexar comprovante → recarregar → confirmar que o link aparece.

