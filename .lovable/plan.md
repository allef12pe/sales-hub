

# Filtros Funcionais + Botão Limpar Filtros

## Problema 1: Filtros de Campaign/Source não afetam os dados
O hook `useLeadsDashboard` não recebe `selectedCampaign` nem `selectedSource`. As RPCs (`get_leads_summary`, `get_leads_by_date`, `get_leads_by_hour`, `get_leads_by_faturamento`, `get_leads_top_campaigns`, `get_funnel_data`) não aceitam esses parâmetros.

## Problema 2: Não existe botão "Limpar Filtros"
Nenhuma das 3 páginas (Leads, Atendimento, Custos) possui um botão para resetar todos os filtros de uma vez.

---

## Solução

### Database: Atualizar 6 RPCs para aceitar `p_campaign` e `p_source` opcionais

Todas as RPCs de leads receberão dois novos parâmetros opcionais (`p_campaign text DEFAULT NULL`, `p_source text DEFAULT NULL`) e adicionarão condições:
```sql
AND (p_campaign IS NULL OR campaign = p_campaign)
AND (p_source IS NULL OR source = p_source)
```

RPCs a atualizar:
- `get_leads_summary`
- `get_leads_by_date`
- `get_leads_by_hour`
- `get_leads_by_faturamento`
- `get_leads_top_campaigns`
- `get_funnel_data` (apenas na subquery de `leads_formulario`, pois `reuniao_agendada`, `reuniao` e `wons` não têm campaign/source)

### Frontend

#### `src/hooks/useLeadsDashboard.ts`
- Aceitar `campaign?: string` e `source?: string` como parâmetros
- Passar `p_campaign` e `p_source` em todas as chamadas RPC
- Incluir nos `queryKey` para refetch automático

#### `src/pages/ComercialLeads.tsx`
- Passar `selectedCampaign` e `selectedSource` para o hook
- Adicionar função `clearFilters` que reseta dateRange, campaign e source

#### `src/components/comercial/LeadsFilters.tsx`
- Aceitar prop `onClearAll?: () => void`
- Renderizar botão "Limpar Filtros" quando qualquer filtro estiver ativo

#### `src/components/comercial/AtendimentoFilters.tsx`
- Aceitar prop `onClearAll?: () => void`
- Botão "Limpar Filtros" quando dateRange ou SDRs estiverem definidos

#### `src/components/comercial/CustosFilters.tsx`
- Aceitar prop `onClearAll?: () => void`
- Botão "Limpar Filtros"

#### `src/pages/ComercialAtendimento.tsx` e `src/pages/ComercialCustos.tsx`
- Adicionar função `clearFilters` e passar para os filtros

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | Atualizar 6 RPCs com parâmetros opcionais |
| `src/hooks/useLeadsDashboard.ts` | Passar campaign/source às RPCs |
| `src/pages/ComercialLeads.tsx` | clearFilters + passar filtros ao hook |
| `src/pages/ComercialAtendimento.tsx` | clearFilters |
| `src/pages/ComercialCustos.tsx` | clearFilters |
| `src/components/comercial/LeadsFilters.tsx` | Botão Limpar |
| `src/components/comercial/AtendimentoFilters.tsx` | Botão Limpar |
| `src/components/comercial/CustosFilters.tsx` | Botão Limpar |

