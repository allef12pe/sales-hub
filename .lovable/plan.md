

# Atualizar Lista de SDRs com Dados Reais

## Resumo
Substituir os dados mock da página `/comercial/prevendas/individual` por dados reais do hook `useUsuarios("SDR")`, exibindo foto e nome dos SDRs ativos. O badge de cargo permanece com valor fictício.

## Mudanças

### 1. `src/pages/PreVendasIndividual.tsx`
- Importar e usar `useUsuarios("SDR")`
- Mapear os usuários retornados para o formato `Person[]`, usando `photoUrl` como `avatarUrl` e um `role` fictício (ex: "SDR Team")
- Adicionar estado de loading

### 2. `src/components/individual/IndividualListPage.tsx`
- Adicionar suporte a `AvatarImage` para exibir a foto quando `avatarUrl` estiver presente
- Adicionar prop `loading?: boolean` para exibir skeletons durante carregamento

## Arquivos

| Arquivo | Ação |
|---------|------|
| `src/pages/PreVendasIndividual.tsx` | Usar `useUsuarios` ao invés de mock |
| `src/components/individual/IndividualListPage.tsx` | Suportar `AvatarImage` e loading state |

