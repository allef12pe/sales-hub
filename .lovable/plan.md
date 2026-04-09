

# Plano: Seletor completo de escopo + persistência de permissões

## Contexto

A tabela `analytics.usuarios_permissoes` suporta diferentes escopos de atribuição:
- **Escopo** (enum `permissao_escopo`): `all`, `proprio`, `usuario`, `time`, `role`, `segmento`
- **Relação** (enum `permissao_relacao`): `none`, `creator`, `assignee`, `owner`
- Colunas opcionais: `usuario_alvo_id`, `time_id`, `role_id`, `segmento_id`

Atualmente o editor só mostra badges de segmentos. Precisa também permitir selecionar **usuários alvo**, **times** e **funções (roles)** como alvos da permissão, e persistir tudo ao salvar.

---

## Mudanças

### 1. Expandir o seletor por usuário no `PermissaoEditorModal`

Cada usuário na lista terá, além do Switch, um seletor de escopo com as seguintes opções em badges/chips clicáveis:

- **Segmentos** — multi-select com os segmentos ativos (já existe)
- **Times** — multi-select com os times disponíveis
- **Funções** — multi-select com as roles disponíveis

O estado por usuário passa a ser:
```typescript
interface UserPermState {
  enabled: boolean;
  segmentos: number[];  // segmento_ids selecionados
  times: number[];      // time_ids selecionados
  roles: number[];      // role_ids selecionados
}
```

Layout visual por usuário:
```text
[Switch] João Silva  SDR   | Segmentos: [MQL] [SQL] | Times: [Vendas] | Funções: [SDR]
```

Cada grupo (Segmentos, Times, Funções) será uma seção de badges agrupada com um label pequeno.

### 2. Carregar estado atual ao abrir o modal

Ao abrir, buscar as permissões existentes para a `permissao` atual via RPC `get_user_permissions` ou query direta. Hidratar o `userPerms` com os registros existentes para que o admin veja o estado real.

Nova RPC ou query para carregar permissões de todos os usuários para uma permissão específica:
```sql
-- Pode usar a RPC existente get_user_permissions iterando, ou criar uma nova:
SELECT usuario_id, segmento_id, time_id, role_id, escopo, relacao_tipo
FROM analytics.usuarios_permissoes
WHERE permissao = 'lead.criar';
```

Criar um novo hook `usePermissoesByPermissao(permissao: string)` que busca essas linhas.

### 3. Persistir ao salvar — lógica de diff

Ao clicar "Salvar alterações":

1. Buscar todas as linhas existentes para a `permissao` atual
2. Comparar com o estado local (`userPerms`)
3. Para cada usuário **habilitado**: inserir linhas que não existem (uma por segmento, time ou role selecionado) usando `upsert_usuario_permissao`
4. Para cada usuário **desabilitado** ou itens removidos: deletar linhas que existiam usando `delete_usuario_permissao`
5. Se um usuário está habilitado mas sem nenhum segmento/time/role selecionado, inserir uma linha com escopo `proprio` e sem alvos

RPCs existentes que serão usadas:
- `upsert_usuario_permissao(p_usuario_id, p_permissao, p_escopo, p_relacao_tipo, p_usuario_alvo_id, p_time_id, p_role_id, p_segmento_id)`
- `delete_usuario_permissao(p_id)`

### 4. Nova RPC para buscar permissões por tipo

Criar migração com função:
```sql
CREATE FUNCTION public.get_permissoes_by_type(p_permissao text)
RETURNS TABLE(id bigint, usuario_id bigint, segmento_id bigint, time_id bigint, role_id bigint, escopo text, relacao_tipo text)
```

### 5. Novo hook `usePermissoesByType`

```typescript
// src/hooks/usePermissoesByType.ts
export function usePermissoesByType(permissao: string) {
  return useQuery({
    queryKey: ["permissoes-by-type", permissao],
    queryFn: () => supabase.rpc("get_permissoes_by_type", { p_permissao: permissao })
  });
}
```

---

## Arquivos a criar/modificar

| Arquivo | Ação |
|---------|------|
| Migration SQL | Nova RPC `get_permissoes_by_type` |
| `src/hooks/usePermissoesByType.ts` | Novo hook |
| `src/components/configuracoes/PermissaoEditorModal.tsx` | Expandir seletor (segmentos + times + roles), carregar estado existente, implementar save com diff |

