

# Corrigir Fuso Horário (UTC-3) em Todas as RPCs

## Problema
As datas no banco estão em UTC+0, mas o CRM Nutshell exibe em UTC-3 (Brasília). Quando as RPCs fazem `start_date::timestamptz`, o PostgreSQL interpreta como UTC+0, causando divergência de ~3 horas nos filtros de data. Leads/wons que ocorreram às 22h em Brasília aparecem no dia seguinte.

## Solução
Em todas as RPCs que filtram por data, substituir:
- `start_date::timestamptz` → `(start_date || 'T00:00:00-03:00')::timestamptz`
- `(end_date || 'T23:59:59')::timestamptz` → `(end_date || 'T23:59:59-03:00')::timestamptz`

Isso faz o PostgreSQL interpretar o intervalo como meia-noite a 23:59 no horário de Brasília.

## RPCs Afetadas (10 funções)

| Função | Filtros a corrigir |
|--------|-------------------|
| `get_funnel_data` | 6 subconsultas com start/end |
| `get_atendimento_data` | ~11 subconsultas com start/end |
| `get_custos_data` | CTE valid_wons, ticket_wons + 7 subconsultas |
| `get_custos_by_date` | 3 CTEs (wons, leads, noshow) |
| `get_leads_summary` | 1 WHERE |
| `get_leads_by_date` | 1 WHERE |
| `get_leads_by_hour` | 1 WHERE |
| `get_leads_by_faturamento` | 1 WHERE |
| `get_leads_top_campaigns` | 1 WHERE |
| `get_leads_by_campaign_classified` | 1 WHERE |
| `get_closer_wons` | 1 WHERE |
| `get_sdr_reunioes` | usa `::date` (sem hora, sem problema) |

## Implementação
Uma única migration SQL que faz `DROP FUNCTION` + `CREATE OR REPLACE` para cada uma das funções afetadas, aplicando a conversão `-03:00` em todos os filtros de data.

As funções `get_sdr_reunioes` e `get_sdr_daily_wons_count` usam cast `::date` sem hora, então não precisam de ajuste.

## Arquivos

| Arquivo | Ação |
|--------|------|
| Migration SQL | Recriar 11 RPCs com timezone -03:00 |

Nenhum arquivo frontend precisa ser alterado — a correção é 100% no banco.

