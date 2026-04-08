
# Autenticação Google OAuth + Vinculação analytics.usuarios

## Implementado
- RPCs `get_usuarios_by_funcao` e `get_sdr_individual_metrics` migradas de `analytics.usuarios_provisorio` para `analytics.usuarios` com JOIN em `analytics.roles`
- RPC `link_auth_user` criada para vincular auth_id ao registro existente por email ou criar novo
- `AuthContext` reescrito com Supabase Auth (Google OAuth)
- Login page atualizada com botão Google real
- ProtectedRoute com loading state

## Pré-requisito (manual)
O Google OAuth precisa estar configurado no Supabase Dashboard:
1. Authentication > Providers > Google — adicionar Client ID e Secret
2. Authentication > URL Configuration — configurar Site URL e Redirect URLs
