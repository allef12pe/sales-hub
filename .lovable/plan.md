

# Corrigir Agrupamento por Data (UTC→BRT) nas RPCs

## Problema Real
As cláusulas `WHERE` já estão corretas com `-03:00`. Porém, os `GROUP BY` em `get_leads_by_date` e `get_custos_by_date` ainda usam `coluna::date`, que converte em UTC. Um registro às `2026-03-27 01:00:00 UTC` (= `2026-03-26 22:00 BRT`) é filtrado corretamente como dia 26, mas **agrupado** no dia 27. Isso causa a divergência com o Nutshell.

## Solução
Trocar `coluna::date` por `(coluna AT TIME ZONE 'America/Sao_Paulo')::date` em todas as RPCs que agrupam por data.

## RPCs Afetadas

| Função | Campo a corrigir |
|--------|-----------------|
| `get_leads_by_date` | `created_at::date` → `(created_at AT TIME ZONE 'America/Sao_Paulo')::date` (SELECT + GROUP BY) |
| `get_custos_by_date` | `data_won::date`, `created_at::date` nas 3 CTEs (wons, leads, noshow) |

## Implementação
Uma migration SQL que recria essas 2 funções com o agrupamento em BRT. As demais RPCs (contagens, médias, somas) não agrupam por data, então não precisam de ajuste.

## Arquivos

| Arquivo | Ação |
|--------|------|
| Migration SQL | Recriar `get_leads_by_date` e `get_custos_by_date` com timezone no GROUP BY |

Nenhum arquivo frontend precisa ser alterado.

