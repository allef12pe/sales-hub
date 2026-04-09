

## Diagnóstico

Os logs do banco confirmam três erros de constraint:

1. **`leads_status_ordem_key`** e **`reuniao_status_ordem_key`**: As colunas `ordem` em `lead_status` e `reuniao_status` possuem constraint UNIQUE. Quando a função `reorder_*_statuses` tenta atualizar `ordem` uma a uma (ex: trocar posição 1 com 2), a primeira UPDATE colide com o valor já existente na outra linha.

2. **`segmentos_condicoes_unique`**: A constraint é `UNIQUE(grupo_id, ordem)`. A função `upsert_segmento_completo` insere condições sem definir a coluna `ordem` (que tem default 1), então todas as condições de um grupo recebem `ordem=1`, violando a constraint na segunda inserção em diante. Isso afeta tanto criação quanto atualização.

## Correções (1 migration SQL)

### 1. Reorder functions: bypass UNIQUE com SET DEFERRABLE ou reset temporário

Alterar as funções `reorder_lead_statuses` e `reorder_reuniao_statuses` para primeiro zerar todas as ordens para valores negativos únicos (evitando conflito), depois atribuir as ordens finais.

```sql
-- Passo 1: SET ordem = -i (valores negativos únicos, sem conflito)
-- Passo 2: SET ordem = i (valores finais)
```

### 2. Segmento completo: incluir ordem nas condições

Alterar o loop de inserção de condições em `upsert_segmento_completo` para gerar um valor incremental de `ordem` por grupo.

```sql
-- Usar row_number ou contador manual para cada condição
INSERT INTO analytics.segmentos_condicoes(grupo_id, entidade_atributo_id, operador, valor_json, ordem)
VALUES (v_grupo_id, ..., v_cond_ordem);
```

### Arquivos alterados
- 1 migration SQL (reescreve as 3 funções)

