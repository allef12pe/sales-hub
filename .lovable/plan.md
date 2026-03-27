

# Corrigir Cálculos de Tempo Médio na RPC `get_atendimento_data`

## Problema
Os três cards de tempo médio estão com cálculos incorretos. A RPC atual usa `bant.created_at` ao invés de `bant.logado_em` para o primeiro contato, e os outros dois podem ter problemas de join ou casting.

## Alteração

### Migration: atualizar a RPC `get_atendimento_data`

Recriar a função corrigindo os 3 subselects de tempo:

1. **Agendamento** (`avg_lead_to_ra_hours`): `avg(reuniao_agendada.agendada_para - leads_formulario.created_at)` em horas — join via `nutshell_lead_id = lead_id`
2. **Fechamento** (`avg_lead_to_won_days`): `avg(wons.data_won - leads_formulario.created_at)` em dias — join via `nutshell_lead_id = lead_number`
3. **Primeiro Contato** (`avg_lead_to_bant_hours`): `avg(bant.logado_em - leads_formulario.created_at)` em horas — join via `nutshell_lead_id = lead_id` (trocar `b.created_at` por `b.logado_em`)

Nenhum arquivo frontend precisa mudar — os componentes já consomem esses campos corretamente.

## Arquivos
- **Migration**: `CREATE OR REPLACE FUNCTION get_atendimento_data` (corrigir os 3 cálculos de tempo)

