

# Analytics de Custos — Tabelas Colapsáveis

## Resumo
Criar `src/components/custos/AnalyticsCustos.tsx` seguindo o mesmo padrão visual do `AnalyticsLeads.tsx` (Accordion + Table), com 5 seções colapsáveis, e plugar no `ComercialCustos.tsx` substituindo o placeholder.

## Componente: `AnalyticsCustos.tsx`

### Seção 1: "Custo por Período"
Colunas: Período | Qtd Leads | Preço/Lead | Qtd Qualificadas | Preço/Qualificadas | Qtd Desqualificadas | Preço/Desqualificadas

### Seção 2: "Custo por Campanha"
- Multi-select no topo da seção com opções: Campanha, Conjunto de Anúncios, Anúncios
- A 1a coluna muda dinamicamente conforme a seleção
- Colunas: [Campanha/Conjunto/Anúncio] | Qtd Leads | Preço/Lead | Qtd Qualificadas | Preço/Qualificadas | Qtd Desqualificadas | Preço/Desqualificadas
- Usar `Select` do Radix para o multi-select (ou toggles/checkboxes)
- Dados mock diferentes para cada agrupamento

### Seção 3: "Custo por Classificação"
Colunas: Período | MQL1 | Preço/MQL1 | MQL2 | Preço/MQL2 | MQL3 | Preço/MQL3

### Seção 4: "Ticket Médio por Closer"
Colunas: Período | Closer | Ticket Médio

### Seção 5: "Custo por No-show, RR, RA, WON"
Colunas: Período | Qtd No-show | Custo/No-show | Qtd RR | Custo/RR | Qtd RA | Custo/RA | Qtd WON | Custo/WON

## Padrão visual
- Mesmo design do `AnalyticsLeads`: `Accordion` com `SectionHeader` (ícone + título + badge "Data Breakdown")
- Tabelas com header `text-[10px] uppercase tracking-widest`, linhas com `hover:bg-muted/10`
- Valores monetários em `text-primary font-bold`

## Alteração em `ComercialCustos.tsx`
- Importar `AnalyticsCustos`
- Substituir `analyticsContent={<Placeholder />}` por `analyticsContent={<AnalyticsCustos />}`

## Arquivos
- **Criar**: `src/components/custos/AnalyticsCustos.tsx`
- **Editar**: `src/pages/ComercialCustos.tsx`

