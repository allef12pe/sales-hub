# Toggle na Seção "Tempo Médio"

## Problema

O toggle dentro do card "Tempo Médio p/ Fechamento" quebra o layout em tablet. 

## Solução

Mover o toggle para o nível da seção (ao lado do título "Tempo Médio") e fazer com que ele controle os dados dos 3 cards simultaneamente.

## Alterações

### 1. `src/pages/ComercialAtendimento.tsx`

- Adicionar `useState<"new_lead" | "criacao">` no componente principal
- Substituir o `SectionLabel` da seção "Tempo Médio" por um header customizado com o toggle ao lado do título (mesmo estilo minimalista: `text-[8px]`, `px-2 py-0.5`)
- Passar `activeTab` como prop para os 3 cards de tempo

### 2. `src/components/atendimento/TempoMedioFechamentoCard.tsx`

- Remover o estado interno e o toggle
- Aceitar prop `activeTab: "new_lead" | "criacao"` para selecionar os dados
- Manter o ícone `Clock` no canto superior direito

### 3. `src/components/atendimento/TempoMedioAgendamentoCard.tsx`

- Aceitar prop `activeTab: "new_lead" | "criacao"`
- Dados mock: New Lead → `1.4d` / `~0.2d`; Criação → `1.1d` / `~0.1d`

### 4. `src/components/atendimento/TempoPrimeiroContatoChart.tsx`

- Aceitar prop `activeTab: "new_lead" | "criacao"`
- Dados mock: New Lead → `18m` / `~3m`; Criação → `14m` / `~2m`

## Arquivos

- **Editar**: `src/pages/ComercialAtendimento.tsx`
- **Editar**: `src/components/atendimento/TempoMedioFechamentoCard.tsx`
- **Editar**: `src/components/atendimento/TempoMedioAgendamentoCard.tsx`
- **Editar**: `src/components/atendimento/TempoPrimeiroContatoChart.tsx`