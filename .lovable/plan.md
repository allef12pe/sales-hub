

# Plano: Corrigir busca de email do closer

## Problema

A query `useCloserEmail` usa `.schema("analytics").from("usuarios")`, mas o schema `analytics` não está exposto na API PostgREST. A request cai no schema `public` onde não existe a tabela `usuarios`, retornando 0 rows e erro `PGRST116`.

## Correção

**Abordagem**: Reutilizar os dados já carregados por `useAllUsuarios` (que chama `get_all_usuarios()` — RPC que já retorna `email`).

### 1. `src/hooks/useAllUsuarios.ts`
- Adicionar `email` ao tipo `UsuarioSimple` e ao `.map()`

### 2. `src/components/reunioes/CriarReuniaoModal.tsx`
- Remover o hook `useCloserEmail` e a query separada
- Obter o email diretamente de `usuarios?.find(u => u.id === closerId)?.email`
- Passar esse email para `useReuniaoAgenda`
- Manter os estados de loading/error: se `usuarios` ainda não carregou, mostrar spinner; se `closerId` selecionado mas email não encontrado, mostrar erro

## Arquivos modificados

| Arquivo | Mudança |
|---|---|
| `src/hooks/useAllUsuarios.ts` | Adicionar `email` ao tipo e ao map |
| `src/components/reunioes/CriarReuniaoModal.tsx` | Remover `useCloserEmail`, usar email do `useAllUsuarios` |

