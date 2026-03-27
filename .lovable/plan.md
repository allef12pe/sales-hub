

# Filtro de Período com Date Range Picker

## Contexto
O plano aprovado anteriormente define filtros de período como Select com opções fixas (7d, 15d, 30d, 90d). O usuário quer um seletor de datas mais flexível.

## Alteração no plano

Substituir o Select de período em **todos os 3 componentes de filtro** (`LeadsFilters`, `AtendimentoFilters`, `CustosFilters`) por um **Date Range Picker** usando `Popover` + `Calendar` (modo `range`) do Shadcn.

### Componente de período (reutilizável)

Criar `src/components/comercial/PeriodFilter.tsx`:
- Um `Popover` com botão que exibe o range selecionado (ex: "01 Mar - 27 Mar 2026")
- Dentro, um `Calendar` com `mode="range"` para selecionar data inicial e final
- Atalhos rápidos como botões secundários: "7d", "15d", "30d", "90d" que preenchem o range automaticamente
- Estado: `DateRange | undefined` com `from` e `to`
- Usa `date-fns` `format` para exibir as datas
- Classe `pointer-events-auto` no Calendar conforme padrão Shadcn

### Integração
Os 3 filtros (`LeadsFilters`, `AtendimentoFilters`, `CustosFilters`) importam `PeriodFilter` no lugar do Select de período.

## Arquivos
- **Criar**: `src/components/comercial/PeriodFilter.tsx`
- **Ajustar**: os 3 filtros (ainda não criados) para usar `PeriodFilter` em vez de Select

