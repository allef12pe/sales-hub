

# Correção: Loading infinito no Histórico de RR

## Problema
Na página `/reuniao-realizada/history`, quando `user?.nutshellId` é `undefined` ou `null`, a função `fetchData` retorna sem nunca setar `isLoading = false`, causando o loading infinito.

## Solução

### `src/pages/ReuniaoRealizadaHistory.tsx`
- Alterar o `useEffect` para verificar se `nutshellId` existe antes de chamar `fetchData`, e caso não exista, setar `isLoading = false` imediatamente (mesmo padrão usado na página de Indicações)
- Mudança no `useEffect` (linhas 95-97):

```ts
useEffect(() => {
  if (!user?.nutshellId) {
    setIsLoading(false);
    return;
  }
  fetchData();
}, [fetchData, user?.nutshellId]);
```

Isso garante que quando não há `nutshellId` (ou quando a RPC retorna 0 registros), a página renderiza normalmente mostrando o estado vazio ("Nenhum resultado encontrado") em vez de ficar no skeleton infinito.

## Paginação
Ambas as páginas (history e history-indicacao) já possuem paginação completa com seletor de itens por página e navegação. Nenhuma alteração necessária.

## Total: 1 edição pontual (3 linhas)

