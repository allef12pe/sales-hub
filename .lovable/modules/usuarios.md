# Módulo: Usuários

## Tabela
- `analytics.usuarios` — id, nome, email, role_id, auth_id, nutshell_id, foto_url, ativo, data_admissao, etc.

## RPCs
- `get_all_usuarios()` → lista completa com role_nome
- `get_usuario_by_email(p_email)` → busca por email
- `get_usuarios_by_funcao(p_funcao)` → lista por nome da função
- `upsert_usuario(p_id, p_nome, p_email, p_role_id, p_ativo)`
- `delete_usuario(p_id)` → desativa usuário
- `link_auth_user(p_auth_id, p_email, p_nome, p_photo)` → vincula auth ao usuario

## Hooks
- `useAllUsuarios()` — query key: `["all-usuarios"]`
- `useUsuarios()` — lista simplificada
- `useAdminMutations().upsertUsuario/deleteUsuario`

## UI
- `src/pages/AdminUsuarios.tsx` — CRUD de usuários com busca, filtro, edição de função e status
- Acesso: `/configuracoes/admin/usuarios`

## Relacionamentos
- `role_id` → `analytics.roles`
- `time_membros` → pertence a times via tabela intermediária
- `auth_id` → `auth.users` (vinculação com Supabase Auth)
