

# Adicionar Barras de Progressão nas Métricas do PersonCard

## Resumo
Adicionar mini barras de progresso abaixo de cada linha de métrica (RA, RR, Assistência) no `PersonCard`, mostrando visualmente o percentual de atingimento da meta.

## Mudança

### `src/components/individual/PersonCard.tsx`
- No componente `MetricRow`, adicionar uma barra de progresso fina (h-1, rounded-full) logo abaixo do texto
- Cor da barra: `bg-primary` sobre fundo `bg-muted`
- Largura proporcional ao percentual (value/total)
- Estilo minimalista: altura 3-4px, sem bordas, cantos arredondados

Layout atualizado de cada métrica:
```text
RA                    22/25 (88%)
[████████████████████░░░]   ← barra h-1

RR                    18/20 (90%)
[█████████████████████░░]

Assist.               14/18 (78%)
[███████████████░░░░░░░░]

─────────────────────────
Faturamento        R$ 142,5k
```

## Arquivos

| Arquivo | Acao |
|---------|------|
| `src/components/individual/PersonCard.tsx` | Adicionar barra de progresso ao `MetricRow` |

