# Módulo: Funções (Roles)

## Tabela
- `analytics.roles` — id, nome

## RPCs
- `get_roles_list()` → lista de funções
- `upsert_role(p_id, p_nome)` → cria/atualiza função, retorna id
- `delete_role(p_id)` → exclui função, desvincula usuários, remove permissões padrão

## Hooks
- `useRoles()` — query key: `["roles-list"]`
- `useAdminMutations().upsertRole/deleteRole`

## UI
- `src/pages/AdminFuncoes.tsx` — CRUD completo com listagem de usuários por função e botão de permissões padrão
- Acesso: `/configuracoes/admin/funcoes`

## Permissões padrão
- Armazenadas em `analytics.permissoes_padrao` com `entidade_tipo = 'role'`
- Gerenciadas via `DefaultPermissoesModal` com `entityType="role"`
- Usadas quando a permissão de um usuário está configurada como "Padrão da Função"
