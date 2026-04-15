

# Plano: Completar a inclusao de nutshell_id em link_auth_user + AuthContext

## Problema
A funcao `link_auth_user` retorna `u.nutshell_id` no SELECT interno, mas a assinatura `RETURNS TABLE` ainda e `(id bigint, nome text, email text, funcao text, photo_url text)` — sem `nutshell_id`. O Postgres ignora a coluna extra. Alem disso, o `INSERT RETURNING` (usuario novo) nao inclui `nutshell_id`.

## Mudancas

### 1. Migracao SQL
Recriar `link_auth_user` com a assinatura correta:

```sql
DROP FUNCTION IF EXISTS public.link_auth_user(uuid, text, text, text);

CREATE OR REPLACE FUNCTION public.link_auth_user(...)
RETURNS TABLE(id bigint, nutshell_id bigint, nome text, email text, funcao text, photo_url text)
```

- O SELECT ja retorna `u.nutshell_id` (manter)
- O INSERT RETURNING deve incluir `analytics.usuarios.nutshell_id`

### 2. `src/contexts/AuthContext.tsx`
- Adicionar `nutshellId?: number` a interface `User`
- No `linkAndBuildUser`, mapear `row.nutshell_id`:
  ```ts
  nutshellId: row.nutshell_id ? Number(row.nutshell_id) : undefined
  ```

| Arquivo | Acao |
|---|---|
| Nova migracao SQL | DROP + CREATE de `link_auth_user` com `nutshell_id` no RETURNS TABLE e no INSERT RETURNING |
| `src/contexts/AuthContext.tsx` | Adicionar `nutshellId` a interface User e mapear do resultado da RPC |

