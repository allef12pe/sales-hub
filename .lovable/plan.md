

## Diagnóstico

**Vasculhei o banco em produção. As migrations anteriores não aplicaram o que prometiam:**

1. **`public.get_proxima_etapa` simplesmente não existe.** Nem em `public`, nem em `analytics`. Conferido em `pg_proc`. Por isso o erro PGRST202 persiste.
2. **`public.get_etapa_dados` não tem lógica de `multi_group`.** O código deployado emite UM item por atributo, com `rows: [{id, valor}]` (uma única coluna por linha). Resultado: 8 itens "Pagamento — Forma", "Pagamento — Valor", etc., cada um com seu próprio `rows`. Por isso a UI vê Cartão e Boleto como duas listas paralelas em vez de dois cartões "Pagamento 1 / Pagamento 2".
3. **Os pagamentos existem** (`wons_pagamento` won_id=1 tem 2 linhas: boleto R$5000 e cartao_credito R$5000), mas a UI não consegue agrupá-los porque a RPC não devolve agrupado.
4. **`_target_for_alias('pg')` está correto** (table=`wons_pagamento`, fk=`won_id`, supports_multi=true). Não precisa mexer.
5. **Bônus**: `lead_status` **não tem coluna `proxima_etapa`** — só `ordem`. Para `lead`, `get_proxima_etapa` precisa cair em `ordem+1`. Para `won` e `reuniao`, lê `proxima_etapa` direto.

---

## Mudanças

### 1. Reescrever `public.get_etapa_dados` — adicionar agrupamento `multi_group`

Após o loop atual de campos (que continua emitindo `single` normalmente), **substituir** o tratamento dos campos `cardinalidade='multi'`. Em vez de emitir N itens com `rows`:

- **Agrupar campos `multi` por `entidade_origem`** (ex: todos com `entidade_tipo='pagamento'` viram UM grupo).
- Para cada grupo, fazer **UM** `SELECT id, * FROM target_table WHERE fk = $1` e montar:

```jsonb
{
  "code": "__group_pagamento__",
  "label": "Pagamentos",
  "entidade_origem": "pagamento",
  "cardinalidade": "multi_group",
  "min_count": 0,
  "obrigatorio": false,
  "campos": [
    {"code":"forma_pagamento", "label":"Forma de Pagamento", "ui_control":"select_static", "dado_tipo":"text", "obrigatorio":true, "opcoes":[...], "lookup_config":null},
    {"code":"valor_pagamento", "label":"Valor", ...},
    {"code":"link_pagamento", "label":"Link", ...},
    ...
  ],
  "registros": [
    {"id": 1, "valores": {"forma_pagamento":"boleto","valor_pagamento":"5000","link_pagamento":null,...}},
    {"id": 2, "valores": {"forma_pagamento":"cartao_credito","valor_pagamento":"5000",...}}
  ]
}
```

Implementação: dentro da RPC, após processar `single`, fazer `SELECT DISTINCT entidade_origem` dos campos do form que têm `cardinalidade='multi'`. Para cada origem, resolver alias→tabela, executar `EXECUTE format('SELECT id, %s FROM %s WHERE %s ORDER BY id', cols_csv, table, where) USING target_id` montando o JSON. Os campos `single` continuam idênticos. A flag `obrigatorio` do grupo = `true` se algum campo do grupo for obrigatório OU se `min_count > 0`.

### 2. Criar `public.get_proxima_etapa(p_entidade_tipo text, p_status_id bigint) RETURNS bigint`

```sql
CASE p_entidade_tipo
  WHEN 'won'     → SELECT proxima_etapa FROM wons_status WHERE id = p_status_id
  WHEN 'reuniao' → SELECT proxima_etapa FROM reuniao_status WHERE id = p_status_id
  WHEN 'lead'    → SELECT id FROM lead_status WHERE ordem = (SELECT ordem+1 FROM lead_status WHERE id = p_status_id) LIMIT 1
END
```
SECURITY DEFINER + `PERFORM auth_check_autenticacao()`.

### 3. Limpeza opcional

Drop `analytics.get_etapa_dados` e `analytics.save_etapa_dados` legadas (frontend só usa `public.*`).

### 4. Frontend — verificar consumo

`DynamicFormBuilder.tsx` já tem o branch `multi_group` (implementado na rodada anterior). Vou apenas conferir que ele lê `campos[]` + `registros[]` exatamente como a nova RPC vai devolver, e que o save envia `__group_pagamento__: [{id?, valores:{}}]` — formato que a `save_etapa_dados` deployada já entende.

`useStatusFormulario.ts` já tipa `EtapaDadosCampo` com `campos?` e `registros?`. Sem mudança.

---

## Arquivos alterados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/<novo>.sql` | Reescrever `public.get_etapa_dados` com bloco de agrupamento `multi_group`. Criar `public.get_proxima_etapa`. Drop das funções legadas em `analytics`. |
| `src/components/shared/DynamicFormBuilder.tsx` | Verificar/ajustar leitura do novo formato (provavelmente nenhuma mudança real, só sanity check). |

## Por que dessa vez vai funcionar

A migration anterior tentou agrupar mas o código que ficou no banco (verifiquei via `pg_get_functiondef`) **não tem nenhum bloco `multi_group`** — só o caminho antigo `rows: [...]`. Vou reescrever a função inteira garantindo o bloco de agregação por origem, e criar `get_proxima_etapa` do zero (a anterior nunca foi commitada no DB).

