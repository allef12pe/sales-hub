

# Fix: Filtros de Custos não refletem nos dados

## Problema
Os filtros de campanha/conjunto/anúncio na página de custos não afetam os gráficos porque:
1. **`CustoCampanhaChart`**: usa `dailySpend` que é o gasto diário agregado de TODA a conta Meta, sem breakdown por campanha. Impossível filtrar client-side.
2. **`CustoLeadsQualChart` e `CustoRaRrWonChart`**: usam `totalSpend` filtrado (correto), mas os denominadores (leads, RA, RR, WON) vêm do Supabase sem relação com campanhas Meta — isso é esperado e correto.

O problema principal é o gráfico de "Custo por Lead/No-Show" que ignora completamente os filtros.

## Solução

### 1. Edge Function `meta-campaigns` — retornar daily com breakdown
Alterar o segundo request (daily) para incluir `level: "ad"` e campos `campaign_name,adset_name,ad_name,spend` com `time_increment: "1"`. Retornar como array de `{ date, campaign_name, adset_name, ad_name, spend }`.

### 2. Hook `useMetaAds` — atualizar tipo `MetaDailySpend`
Adicionar `campaign_name`, `adset_name`, `ad_name` ao tipo `MetaDailySpend`.

### 3. Página `ComercialCustos` — filtrar `dailySpend`
Criar `filteredDailySpend` usando `useMemo` com os mesmos filtros de campanha/conjunto/anúncio, e agregar por data para passar ao chart.

### 4. `CustoCampanhaChart` — sem mudanças na interface
Já recebe `dailySpend` como prop, continuará funcionando normalmente.

## Arquivos

| Arquivo | Ação |
|---------|------|
| `supabase/functions/meta-campaigns/index.ts` | Daily request com level=ad e campos de campanha |
| `src/hooks/useMetaAds.ts` | Atualizar tipo e parsing do daily |
| `src/pages/ComercialCustos.tsx` | Filtrar dailySpend antes de passar ao chart |

