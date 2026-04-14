

# Plano: Remover `step_submitted` das RPCs de detalhe do lead

## Problema
A coluna `step_submitted` é `smallint` no banco mas as RPCs declaram `integer`, causando erro `42804`. O usuário confirmou que esse campo não é necessário.

## Solução
Recriar `get_lead_detail` e `get_lead_detail_by_number` removendo `step_submitted` do `RETURNS TABLE` e do `SELECT`.

## Mudanças

| Arquivo | Ação |
|---|---|
| Nova migração SQL | DROP + CREATE de `get_lead_detail(bigint)` e `get_lead_detail_by_number(bigint)` sem a coluna `step_submitted` |
| `src/hooks/useLeadDetail.ts` | Remover `step_submitted` da interface `LeadDetail` |

