

# Corrigir Join do Fechamento na RPC `get_atendimento_data`

## Problema
O join do cálculo de fechamento usa `lf.nutshell_lead_id = w.lead_number`, mas o campo correto na tabela `wons` é `lead_id`, não `lead_number`.

## Alteração
Na RPC `get_atendimento_data`, trocar a linha:
```sql
JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = w.lead_number
```
por:
```sql
JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = w.lead_id
```

## Arquivo
- **Migration**: `CREATE OR REPLACE FUNCTION get_atendimento_data` (corrigir join do fechamento)

