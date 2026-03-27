

# Gráfico "Taxa de BANTs por Qualificação"

## O que será feito
Criar um novo componente de gráfico de barras com toggle entre "Qualificados" e "Desqualificados", mostrando a taxa de BANTs. Será adicionado como uma nova row na página de Atendimento.

## Componente: `src/components/atendimento/TaxaBantsChart.tsx`

- Toggle com 2 opções: **Qualificados** (verde) e **Desqualificados** (vermelho)
- Gráfico de barras (BarChart do Recharts) com dados mock por dia da semana
- Mesmo padrão visual do `TaxasConversaoChart`: Card com título, subtítulo, botões toggle no canto superior direito, barra de legenda com bolinha colorida

### Dados mock
```
SEG-DOM com valores para qualificados e desqualificados
```

## Alteração: `src/pages/ComercialAtendimento.tsx`

Adicionar o novo gráfico em uma nova row (Row 4) após os cards de No-Show/RR/Tempo:

```tsx
{/* Row 4: Taxa de BANTs */}
<TaxaBantsChart />
```

## Arquivos
- **Criar**: `src/components/atendimento/TaxaBantsChart.tsx`
- **Editar**: `src/pages/ComercialAtendimento.tsx`

