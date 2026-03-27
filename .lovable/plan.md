

# Integrar Meta Ads (Spend + Filtros Dinâmicos) na Página de Custos

## Visão Geral

Copiar a edge function `meta-campaigns` do projeto Campaign Insight Hub, criar o hook `useMetaAds`, e popular os filtros de Campanha, Conjunto de Anúncios e Anúncios dinamicamente com os dados reais retornados pela Meta API. Os secrets `META_ACCESS_TOKEN` e `META_AD_ACCOUNT_ID` já existem neste projeto.

## Etapas

### 1. Criar Edge Function `meta-campaigns`
Copiar a edge function do outro projeto (praticamente idêntica). Ela recebe `{ date_from, date_to }`, chama a Meta Graph API v21.0 no nível `ad`, pagina automaticamente, e retorna os dados agregados por `campaign_name + adset_name + ad_name` com `spend`, `impressions` e `clicks`.

- **Arquivo**: `supabase/functions/meta-campaigns/index.ts`

### 2. Criar Hook `useMetaAds`
Adaptar o hook do outro projeto. Usa `supabase.functions.invoke('meta-campaigns')` com react-query. Retorna `MetaAdRow[]` com `campaign_name`, `adset_name`, `ad_name`, `spend`, `impressions`, `clicks`.

- **Arquivo**: `src/hooks/useMetaAds.ts`

### 3. Atualizar `CustosFilters` com Filtros Dinâmicos
O componente passará a receber os dados da Meta e o período do `PeriodFilter`. Os selects de Campanha, Conjunto e Anúncio serão populados dinamicamente a partir dos nomes distintos retornados pela API. A seleção de Conjunto filtra os Anúncios disponíveis (cascata).

Estado gerenciado:
- `dateRange` (do PeriodFilter)
- `selectedCampanha`
- `selectedConjunto`
- `selectedAnuncio`
- `selectedCloser` (mantém mock por enquanto)

Props de saída via callback `onChange` para o componente pai.

- **Arquivo**: `src/components/comercial/CustosFilters.tsx`

### 4. Atualizar `ComercialCustos` (página)
A página passa a:
1. Manter o estado dos filtros (período, campanha, conjunto, anúncio)
2. Chamar `useMetaAds(dateFrom, dateTo)`
3. Passar os dados filtrados da Meta e o spend total para os componentes filhos como props
4. Os cards e gráficos ainda exibem dados mock nos valores de leads/wons, mas agora recebem o `totalSpend` real para quando forem integrados

- **Arquivo**: `src/pages/ComercialCustos.tsx`

## Fluxo de Dados

```text
PeriodFilter (dateRange)
       │
       ▼
useMetaAds(dateFrom, dateTo) → MetaAdRow[]
       │
       ├─► CustosFilters: popula selects de Campanha/Conjunto/Anúncio
       │
       └─► filteredAds (aplicando filtros selecionados)
              │
              ├─► totalSpend = sum(filteredAds.spend)
              ├─► spendByCampaign = group by campaign_name
              ├─► spendByAdset = group by adset_name
              └─► spendByAd = group by ad_name
```

## Arquivos Modificados/Criados
| Arquivo | Ação |
|---------|------|
| `supabase/functions/meta-campaigns/index.ts` | Criar (cópia do outro projeto) |
| `src/hooks/useMetaAds.ts` | Criar |
| `src/components/comercial/CustosFilters.tsx` | Editar (filtros dinâmicos) |
| `src/pages/ComercialCustos.tsx` | Editar (orquestrar estado + hook) |

## Observações
- Os cards (ROAS, Faturamento, Ticket Médio) e gráficos continuam com dados mock por enquanto — esta etapa foca em trazer o spend e popular os filtros
- O filtro "Closer" permanece com dados mock (não vem da Meta)
- Os secrets `META_ACCESS_TOKEN` e `META_AD_ACCOUNT_ID` já estão configurados

