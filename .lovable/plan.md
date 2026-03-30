

# Métricas Individuais — Lista de Pessoas

## Resumo
Substituir as páginas placeholder de Pré-Vendas Individual e Closer Individual por uma listagem de colaboradores seguindo o design da imagem: título com underline colorido, campo de busca por nome, e lista de cards com avatar, nome, cargo (badge colorido) e seta de navegação.

## Design (baseado na imagem)

```text
Métricas individuais
────── (linha colorida - amarela para PV, azul para Closers)

┌─────────────────────────────────┐
│ 🔍 Buscar por nome...           │
└─────────────────────────────────┘

┌─ Avatar ─ Lucas Almeida ──────── > ┐
│            SDR ELITE                │
├─ Avatar ─ Bia Lindus ──────────── > ┤
│            SDR TEAM                 │
├─ Avatar ─ Roberto Biancos ──── > ┤
│            SDR TEAM                 │
├─ Avatar ─ Julia M. ───────────── > ┤
│            SDR JUNIOR               │
└─────────────────────────────────────┘
```

Cada item é um row escuro com avatar circular, nome em branco, badge colorido do cargo, e chevron à direita. Ao clicar, futuramente navegará para o detalhe do colaborador.

## Plano

### 1. Criar componente `IndividualListPage`
- Props: `title`, `accentColor` (cor do underline), `people` (array mock)
- Input de busca que filtra por nome
- Lista de items com: Avatar (iniciais), nome, badge de cargo, ChevronRight
- Badge com cores por nível (Elite=amarelo, Team=azul, Junior=cinza, Senior=verde, Pleno=azul)

### 2. Reescrever `PreVendasIndividual.tsx`
- Usar `IndividualListPage` com cor amarela
- Mock: Lucas Almeida (SDR Elite), Bia Lindus (SDR Team), Roberto Biancos (SDR Team), Julia M. (SDR Junior)

### 3. Reescrever `CloserIndividual.tsx`
- Usar `IndividualListPage` com cor azul/primary
- Mock: Carlos Silva (Closer Senior), Ana Costa (Closer Pleno), Pedro Santos (Closer Junior), Maria Oliveira (Closer Pleno)

## Arquivos

| Arquivo | Ação |
|---------|------|
| `src/components/individual/IndividualListPage.tsx` | Criar componente compartilhado |
| `src/pages/PreVendasIndividual.tsx` | Reescrever com lista e mock data |
| `src/pages/CloserIndividual.tsx` | Reescrever com lista e mock data |

