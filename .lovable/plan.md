

# Plano: Corrigir RPCs de detalhe do lead (tipo de dados + nomes de tabela)

## Problema raiz identificado
Os logs do Postgres mostram repetidamente: **"structure of query does not match function result type"**.

Duas causas:
1. **Tipos incompatíveis**: as RPCs `get_lead_id_by_number`, `get_lead_detail` e `get_lead_detail_by_number` declaram retorno `integer`, mas **todas as colunas relevantes na tabela `analytics.leads_formulario` sao `bigint`** (id, leadNumber, status_id, assignee_id, sdr_id, closer_id, creator_id, nutshell_lead_id, etapa_id).
2. **Nomes de tabela errados**: as RPCs fazem JOIN com `analytics.lead_statuses` e `analytics.produtos`, mas as tabelas reais sao `analytics.lead_status` e `analytics.produto`.

## Correção

Uma única migração SQL que:

1. **DROP** das 3 funções com assinatura errada:
   - `get_lead_id_by_number(integer)`
   - `get_lead_detail(integer)`
   - `get_lead_detail_by_number(integer)`

2. **Recria `get_lead_id_by_number(bigint)`** retornando `TABLE(id bigint)`, usando `l."leadNumber" = p_lead_number`.

3. **Recria `get_lead_detail(bigint)`** com todos os campos retornando `bigint` onde necessário, JOINs corretos (`analytics.lead_status`, `analytics.produto`), e filtro `deletado IS NOT TRUE`.

4. **Recria `get_lead_detail_by_number(bigint)`** igual ao `get_lead_detail` mas filtrando por `l."leadNumber" = p_lead_number`.

5. GRANT para `authenticated` e `service_role`.

### Frontend
Nenhuma mudança necessária no código TypeScript. O fluxo atual em `Leads.tsx` e `LeadProfileView.tsx` já está correto:
- `useLeadIdByNumber(leadNumber)` -> resolve id
- `useLeadDetail(leadId)` -> carrega perfil

O problema é 100% no banco.

### Detalhes técnicos

```text
Tabela real                 | Tipo da coluna
----------------------------|---------------
leads_formulario.id         | bigint
leads_formulario.leadNumber | bigint
leads_formulario.status_id  | bigint
leads_formulario.etapa_id   | bigint
(todos os _id)              | bigint

Tabela real     | Nome usado na RPC (ERRADO)
----------------|---------------------------
lead_status     | lead_statuses
produto         | produtos
```

## Resultado esperado
- `/leads/256174` resolve o id `56083` via `get_lead_id_by_number`
- `get_lead_detail(56083)` retorna o payload completo
- Perfil do lead abre normalmente

## Arquivos
| Arquivo | Ação |
|---|---|
| Nova migração SQL | DROP + CREATE das 3 RPCs com tipos e tabelas corretos |

