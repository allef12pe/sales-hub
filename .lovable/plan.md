

# Corrigir Deslocamento de Timezone nos Gráficos

## Problema
`new Date("2026-03-11")` interpreta como UTC midnight, que no fuso BR (UTC-3) vira 10/03 21h. O `format()` então exibe "10/03" ao invés de "11/03". Isso afeta todos os gráficos que usam datas do `byDate`.

## Causa Raiz
Em `VolumeChart.tsx` e `SeasonalityHeatmap.tsx`, o parse `new Date(d.date)` sem sufixo de timezone desloca as datas em -1 dia.

## Correção
Trocar `new Date(d.date)` por `new Date(d.date + "T00:00:00")` (ou usar `parseISO` de date-fns) em todos os componentes que consomem `LeadsByDate`:

### 1. `src/components/comercial/VolumeChart.tsx`
- Linha do granularity "Dia": `new Date(d.date)` → `new Date(d.date + "T00:00:00")`
- Linhas do agrupamento Semana/Mês: mesmo ajuste no `new Date(d.date)` dentro do `forEach`

### 2. `src/components/comercial/SeasonalityHeatmap.tsx`
- Qualquer `new Date(d.date)` → `new Date(d.date + "T00:00:00")`

## Impacto
Nenhuma mudança de backend. Apenas 2 arquivos frontend. Todos os labels de data passarão a exibir o dia correto.

