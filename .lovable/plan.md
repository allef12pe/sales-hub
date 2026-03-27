

# Corrigir Layout Vertical do Funil de Vendas (Mobile)

## Problema
No layout mobile, os labels (LEADS, MQL, etc.) ficam dentro das barras do funil junto com os números, causando texto quebrado e ilegível, especialmente nas barras menores. As cores das fontes também dificultam a leitura em alguns estágios.

## Solução
Reestruturar o layout mobile para que cada linha do funil seja composta por **label à esquerda (fora da barra)** e **barra com número dentro (à direita)**. Isso garante que o label nunca seja cortado e os números fiquem centralizados na barra colorida.

## Alterações em `src/components/comercial/FunnelChart.tsx`

### Layout mobile (substituir bloco `md:hidden`):
- Cada estágio vira uma linha com `flex` horizontal:
  - **Coluna esquerda** (largura fixa ~50px): label do estágio em `text-foreground` (sempre legível)
  - **Coluna direita**: barra colorida com largura proporcional (100%, 85%, 70%...), contendo o valor e a porcentagem em `text-white` ou `text-foreground` com contraste adequado
- Manter o `clipPath` de trapézio apenas na barra, não na linha toda
- Cores de fonte: usar `text-white` para estágios escuros (SQL, RA, RR, WON) e `text-foreground` para claros

### Contraste de fontes:
- Labels fora da barra: sempre `text-foreground` (visível no fundo do card)
- Números dentro da barra: `text-white font-black` para barras com `bg-primary/50+` e `bg-green-500`; `text-foreground` para barras claras (`bg-primary/10`, `bg-primary/30`)

## Arquivo
- **Editar**: `src/components/comercial/FunnelChart.tsx` (bloco mobile, linhas 67-98)

