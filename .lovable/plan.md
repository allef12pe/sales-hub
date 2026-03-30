

# Adicionar Filtro de SDR na Página de Atendimento

## Resumo
Adicionar um campo de seleção "SDR" no filtro da página `/comercial/prevendas/gerencial/atendimento` que lista todos os SDRs da tabela `analytics.usuarios_provisorio` (onde `funcao = 'SDR'`), com busca por nome.

## Abordagem

### 1. Criar hook `useUsuarios` para buscar SDRs/Closers
- Novo arquivo `src/hooks/useUsuarios.ts`
- Query na tabela `analytics.usuarios_provisorio` via RPC (a tabela está no schema `analytics`, não acessível diretamente pelo SDK)
- Criar uma RPC `get_usuarios_by_funcao` que recebe `funcao` como parâmetro e retorna `id`, `nome`, `nutshell_id`, `photo_url`
- O hook expõe os dados tipados: `{ id, nome, nutshellId, photoUrl }`

### 2. Criar migration — RPC `get_usuarios_by_funcao`
```sql
CREATE OR REPLACE FUNCTION public.get_usuarios_by_funcao(p_funcao text)
RETURNS TABLE(id integer, nome text, nutshell_id integer, photo_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT u.id, u.nome, u.nutshell_id, u.photo_url
  FROM analytics.usuarios_provisorio u
  WHERE u.funcao = upper(p_funcao)
  ORDER BY u.nome;
$$;
```

### 3. Atualizar `AtendimentoFilters`
- Adicionar props: `sdrs` (lista), `selectedSdrId`, `onSdrChange`
- Usar um `Popover` com `Command` (cmdk) para permitir busca por nome
- Exibir "Todos os SDRs" como opção padrão
- Estilo consistente com os filtros existentes (h-9, text-xs)

### 4. Atualizar `ComercialAtendimento`
- Adicionar state `selectedSdrId` (number | null)
- Chamar `useUsuarios('SDR')` para obter a lista
- Passar os dados para `AtendimentoFilters`
- Por enquanto o `selectedSdrId` não filtra os dados (será conectado depois)

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | Criar RPC `get_usuarios_by_funcao` |
| `src/hooks/useUsuarios.ts` | Criar hook para buscar usuários por função |
| `src/components/comercial/AtendimentoFilters.tsx` | Adicionar combobox de SDR com busca |
| `src/pages/ComercialAtendimento.tsx` | Adicionar state e passar dados ao filtro |

