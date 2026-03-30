

# Métricas Individuais — Adicionar Filtro "Nome SDR"

## Resumo
Acrescentar um campo de busca por nome na aba "Seleção" das páginas individuais, permitindo que o líder filtre os cards rapidamente digitando o nome do SDR/Closer.

## Mudanças

### 1. `IndividualMetricsPage.tsx` (componente compartilhado - a ser criado)
- Adicionar um `Input` com ícone de busca (`Search`) e placeholder "Buscar por nome..."
- Posicionar entre os botões de time e o grid de cards
- Filtrar os cards exibidos pelo texto digitado (case-insensitive, match parcial no nome)
- Na rota de Closers, o label será "Nome Closer" em vez de "Nome SDR"

### 2. Layout do filtro

```text
[Selecionar Todos] [Selecionar Biancos] [Selecionar Lindus]   ← só Pré-Vendas

🔍 Buscar por nome...                    [Ordenar por ▾]

┌──────────┐ ┌──────────┐ ┌──────────┐
│  Cards filtrados pelo texto digitado  │
└──────────┘ └──────────┘ └──────────┘
```

### 3. Lógica
- Estado local `searchTerm` no componente
- `filteredPeople = mockPeople.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))`
- Aplicado antes da ordenação por performance
- Campo limpa com botão X quando há texto

## Arquivos

| Arquivo | Ação |
|---------|------|
| `src/components/individual/IndividualMetricsPage.tsx` | Adicionar Input de busca por nome com filtragem |

Nenhum outro arquivo precisa ser alterado — o filtro é interno ao componente compartilhado.

