

# Gráfico de Barras — Custo por Campanha ao Longo do Tempo

## Problema
O componente `CustoCampanhaChart` exibe apenas valores agregados (texto). O pedido é transformá-lo em um **BarChart temporal** com granularidade (Dia/Semana/Mês), onde cada período mostra 3 barras: Custo por WON, Custo por Lead, Custo por No-Show.

## Dados Necessários (por período)
- **Spend diário** da Meta (não disponível hoje — a edge function agrega tudo)
- **Contagens diárias** de WONs, Leads e No-Shows do banco

## Plano

### 1. Edge Function `meta-campaigns` — retornar spend diário
Adicionar `time_increment: "1"` nos params da Meta API e, além do array `ads` agregado, retornar um array `daily` com `{ date, spend }`. A API da Meta já suporta isso nativamente via `time_increment`.

### 2. Nova RPC `get_custos_by_date`
Retorna por dia: `date`, `won_count`, `leads_count`, `noshow_count` no período filtrado. Usa as mesmas tabelas já existentes (`wons`, `leads_formulario`, `noshow`), agrupadas por data.

### 3. Hook `useMetaAds` — expor dados diários
O hook passa a retornar `{ ads, daily }` onde `daily: { date: string, spend: number }[]`.

### 4. Novo hook `useCustosByDate`
Chama a RPC `get_custos_by_date` e retorna os arrays de contagem por dia.

### 5. Componente `CustoCampanhaChart` — reescrever como BarChart
- Toggle de granularidade: Dia / Semana / Mês (badges, mesmo padrão do VolumeChart)
- Agrupa dados por granularidade selecionada (soma spend e contagens no bucket)
- Calcula custo unitário: `spend / count` para cada métrica
- 3 barras por período (WON em verde, Lead em amarelo, No-Show em vermelho)
- Tooltip formatado em R$
- Eixo X: label do período, Eixo Y: valor em R$

### 6. `ComercialCustos.tsx` — passar dados de série temporal
Passa `dailySpend` e `custosByDate` como props ao componente.

## Arquivos

| Arquivo | Ação |
|---------|------|
| `supabase/functions/meta-campaigns/index.ts` | Editar (adicionar `time_increment` + array `daily`) |
| Migration SQL | Criar RPC `get_custos_by_date` |
| `src/hooks/useMetaAds.ts` | Editar (expor `daily`) |
| `src/hooks/useCustosByDate.ts` | Criar |
| `src/components/custos/CustoCampanhaChart.tsx` | Reescrever (BarChart temporal + granularidade) |
| `src/pages/ComercialCustos.tsx` | Editar (orquestrar novos hooks + props) |

