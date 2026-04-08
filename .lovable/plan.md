

# Migrar RPCs de `usuarios_provisorio` para `analytics.usuarios`

## Contexto
Atualmente, as RPCs `get_sdr_individual_metrics`, `get_usuarios_by_funcao` e `link_auth_user` (planejada) referenciam `analytics.usuarios_provisorio`. A tabela correta é `analytics.usuarios`, que tem estrutura ligeiramente diferente:

| Campo | `usuarios_provisorio` | `usuarios` |
|-------|----------------------|------------|
| foto | `photo_url` | `foto_url` |
| função | `funcao` | `role_id` (FK para `analytics.roles`) |
| auth | — | `auth_id` (já existe) |

A tabela `analytics.roles` mapeia: 1=sdr, 2=closer, 3=admin, 4=supervisor, 5=gerente, 6=financeiro.

## Alterações

### 1. Migration SQL — Recriar 2 RPCs

**`get_usuarios_by_funcao`**: Alterar para fazer JOIN com `analytics.roles` e usar `foto_url` em vez de `photo_url`.

```sql
CREATE OR REPLACE FUNCTION public.get_usuarios_by_funcao(p_funcao text)
RETURNS TABLE(id integer, nome text, nutshell_id integer, photo_url text)
AS $$
  SELECT u.id::integer, u.nome::text, u.nutshell_id::integer, u.foto_url::text AS photo_url
  FROM analytics.usuarios u
  JOIN analytics.roles r ON r.id = u.role_id
  WHERE upper(r.nome) = upper(p_funcao) AND u.ativo = true AND u.deletado = false
  ORDER BY u.nome;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public';
```

**`get_sdr_individual_metrics`**: Trocar todas as referências de `analytics.usuarios_provisorio` para `analytics.usuarios`, e `photo_url` para `foto_url`. O campo `cargo` virá do JOIN com `analytics.roles`.

### 2. Migration SQL — RPC `link_auth_user` (para o login Google)

Usar `analytics.usuarios` em vez de `usuarios_provisorio`:
- Buscar por email
- Se encontrar, vincular `auth_id`
- Se não encontrar, inserir novo registro

### 3. `src/contexts/AuthContext.tsx` — Reescrever com Supabase Auth
- Substituir mock por `supabase.auth.onAuthStateChange`
- Chamar RPC `link_auth_user` ao detectar sessão
- Expor `loginWithGoogle()` e `logout()`

### 4. `src/pages/Login.tsx` — Botão Google real
- Remover formulário de email/senha mock
- Botão "Entrar com Google" chamando `signInWithOAuth`

### 5. `src/components/ProtectedRoute.tsx` — Loading state
- Aguardar verificação da sessão antes de redirecionar

## Pré-requisito (manual)
O Google OAuth precisa estar configurado no Supabase Dashboard:
1. Authentication > Providers > Google — adicionar Client ID e Secret
2. Authentication > URL Configuration — configurar Site URL

## Arquivos modificados

| Arquivo | Ação |
|---------|------|
| Migration SQL | Recriar `get_usuarios_by_funcao`, `get_sdr_individual_metrics`, criar `link_auth_user` — todos usando `analytics.usuarios` |
| `src/contexts/AuthContext.tsx` | Reescrever com Supabase Auth + Google OAuth |
| `src/pages/Login.tsx` | Botão Google real |
| `src/components/ProtectedRoute.tsx` | Adicionar loading state |

