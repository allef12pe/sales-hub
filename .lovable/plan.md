

# Corrigir Filtro de Data no Cálculo de Tempo Médio de Fechamento

## Problema
Na RPC `get_atendimento_data`, o cálculo de `avg_lead_to_won_days` filtra por `lf.created_at` (data de criação do lead), mas deveria filtrar por `w.data_won` (data do fechamento). Isso causa valores negativos quando um Won do período tem lead criado depois do Won.

## Correção
Na subquery de `avg_lead_to_won_days`, trocar o WHERE de:
```sql
WHERE lf.created_at >= start_date::timestamptz 
  AND lf.created_at <= (end_date||'T23:59:59')::timestamptz
```
Para:
```sql
WHERE w.data_won >= start_date::timestamptz 
  AND w.data_won <= (end_date||'T23:59:59')::timestamptz
```

## Arquivo

| Arquivo | Ação |
|---------|------|
| Migration SQL | Alterar RPC `get_atendimento_data` — mudar filtro da subquery de fechamento |

