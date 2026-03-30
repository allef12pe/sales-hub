

# Barras de Progressão Dinâmicas com Cores por Estado

## Resumo
Alterar o `MetricRow` no `PersonCard.tsx` para refletir 3 estados visuais de meta:

```text
< 100%  → barra cinza (bg-muted-foreground/30), valor atual branco
= 100%  → barra verde (bg-green-500), valor atual verde
> 100%  → barra amarela (bg-yellow-400), valor atual amarelo, % mostra >100
```

## Regras
- `value` (número atual): cor dinâmica conforme estado
- `total` (meta): sempre branco (`text-foreground`)
- `%`: mesma cor do valor atual
- Barra: `width` capped em 100%, cor muda conforme estado
- Percentual exibe valor real (ex: 110%, 125%)

## Mudança no `MetricRow`

```tsx
const MetricRow = ({ label, value, total }) => {
  const percentage = pct(value, total);
  const exceeded = percentage > 100;
  const met = percentage === 100;

  // Cores dinâmicas
  const valueColor = exceeded ? "text-yellow-400" : met ? "text-green-500" : "text-foreground";
  const barColor = exceeded ? "bg-yellow-400" : met ? "bg-green-500" : "bg-muted-foreground/30";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground">
          <span className={valueColor}>{value}</span>/{total}{" "}
          <span className={valueColor}>({percentage}%)</span>
        </span>
      </div>
      <div className="h-1 w-full rounded-full bg-muted">
        <div className={cn("h-1 rounded-full transition-all", barColor)}
          style={{ width: `${Math.min(percentage, 100)}%` }} />
      </div>
    </div>
  );
};
```

## Arquivos

| Arquivo | Ação |
|---------|------|
| `src/components/individual/PersonCard.tsx` | Atualizar `MetricRow` com lógica de cores por estado |

