

## Bug

Em `public.save_etapa_dados`, no UPDATE de campos single (linhas 169–171) e implicitamente no path multi_group de UPDATE de coluna existente, o `where_clause` retornado por `_target_for_alias` contém `$1`, mas o `format()` monta `UPDATE ... SET %I = $1 WHERE <where com $1>` — gerando dois `$1` no mesmo SQL. Ambos vinculam ao primeiro `USING` (`v_value`, tipo `text`), o que faz `id = 'texto'` ou `won_id = 'texto'` quebrar com:

```
operator does not exist: bigint = text
```

## Correção (1 migration)

Reescrever `public.save_etapa_dados` trocando o placeholder do `where_clause` para `$2` antes de injetar no `format`. Aplico em dois pontos:

1. **Single field** (linha ~170): 
   ```sql
   v_where_fixed := replace(v_target.where_clause, '$1', '$2');
   EXECUTE format('UPDATE %s SET %I = $1 WHERE %s', v_target.target_table, v_db_col, v_where_fixed)
     USING v_value, v_target.target_id;
   ```

2. **Multi_group existing-ids fetch** (linhas 67–68): aqui só tem `$1` no where, então mantém — mas garanto que `USING v_t_id` (bigint) bate com o `$1`. Já está correto.

3. **Multi_group UPDATE de registro existente** (linhas 89–90): já usa `WHERE id = $2` literal, sem conflito. Mantém.

Adicionalmente, casto `v_field_value` para `text` explicitamente no `USING` para defender contra colunas tipadas (ex.: numeric, boolean) — Postgres aceita conversão implícita de literal text via `format` com `quote_literal`, mas o caminho `USING $1` sem cast é arriscado. Solução: detectar tipo da coluna em `information_schema.columns` e fazer cast no SET, ex.: `SET %I = $1::%s`. Implementação enxuta:

```sql
SELECT data_type INTO v_col_type
FROM information_schema.columns
WHERE table_schema='analytics' AND table_name=split_part(v_t_table,'.',2) AND column_name=v_db_col;

EXECUTE format('UPDATE %s SET %I = NULLIF($1,'''')::%s WHERE id = $2',
  v_t_table, v_db_col, v_col_type) USING v_field_value, v_rec_id;
```

Aplico o mesmo cast no path single field.

## Arquivos alterados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/<novo>.sql` | Reescrever `public.save_etapa_dados` corrigindo placeholders e adicionando cast por `data_type` da coluna |

## Por que resolve

- Elimina o duplo `$1` que fazia `where_clause` receber valor `text` em vez do `bigint` do `target_id`.
- Cast dinâmico via `data_type` evita o mesmo erro caso a coluna alvo seja `numeric`/`bigint`/`boolean` e o valor venha como string do JSON.

