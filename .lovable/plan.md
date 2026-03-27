

# Melhorias no Gráfico "Análise de Latência"

## Alterações em `src/pages/SdrMetricas.tsx`

### 1. Exibir valor absoluto no eixo X
Alterar `LATENCY_DATA` para incluir o valor no label do eixo, ex: `"SEG\n(22m)"`, ou usar um `tick` customizado no `XAxis` que renderize o dia na primeira linha e `(Xm)` abaixo.

Abordagem: usar `tick` customizado (componente React) no `XAxis` que renderiza duas linhas de texto via `<text>` SVG — o nome do dia e abaixo `(Xm)`.

### 2. Tooltip com bolinha (dot) ao passar o mouse
- Adicionar `<Tooltip>` com `contentStyle` estilizado (fundo escuro, borda, rounded)
- Adicionar `activeDot={{ r: 5, stroke: "hsl(var(--primary))", strokeWidth: 2, fill: "hsl(var(--primary))" }}` no componente `<Area>` para exibir a bolinha no hover
- O tooltip mostrará o valor em minutos

## Arquivo
- **Editar**: `src/pages/SdrMetricas.tsx`

