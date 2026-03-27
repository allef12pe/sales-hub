

# Reorganização da Página de Atendimento

## Resumo
Reorganizar os cards em duas seções separadas por um divisor visual: **Indicadores Gerais** e **Tempo Médio**. Transformar "Tempo até o Primeiro Contato" de gráfico para card simples. Criar novo card "Tempo Médio para Fechamento" com toggle.

## 1. Transformar `TempoPrimeiroContatoChart` em Card simples

**Editar**: `src/components/atendimento/TempoPrimeiroContatoChart.tsx`

Remover o gráfico de barras. Substituir pelo formato de card KPI (igual ao `TempoMedioAgendamentoCard`):
- Título: "Tempo até o Primeiro Contato"
- Ícone: `Timer` (lucide)
- Valor principal: `18m` (mock)
- Delta: `~3m`
- Descrição: "Média geral de primeiro contato"

## 2. Criar `TempoMedioFechamentoCard`

**Criar**: `src/components/atendimento/TempoMedioFechamentoCard.tsx`

Card com toggle (mesmo padrão do `TaxaRaCard`):
- Título: "Tempo Médio para Fechamento"
- Toggle: **POR NEW LEAD** | **POR CRIAÇÃO**
- Dados mock: New Lead → `12.3d` / `~1.5d`; Criação → `8.7d` / `~0.8d`
- Ícone: `Clock` (lucide)

## 3. Reorganizar layout com seções

**Editar**: `src/pages/ComercialAtendimento.tsx`

Estrutura:

```
── Seção "Indicadores Gerais" (label + separador)
   └─ Grid 3 colunas: ReunioesAgendadasCard, TaxaRaCard, TaxaContatoCard

── Seção "Tempo Médio" (label + separador)
   └─ Grid 3 colunas: TempoMedioAgendamentoCard, TempoMedioFechamentoCard, TempoPrimeiroContatoCard

── (restante: gráficos de conversão, efetividade, no-show, RR, BANTs)
```

O divisor será um `<div>` com texto uppercase `text-[10px] text-muted-foreground tracking-widest` + `<Separator>` abaixo, criando uma separação visual leve entre as seções.

## Arquivos
- **Editar**: `src/components/atendimento/TempoPrimeiroContatoChart.tsx`
- **Criar**: `src/components/atendimento/TempoMedioFechamentoCard.tsx`
- **Editar**: `src/pages/ComercialAtendimento.tsx`

