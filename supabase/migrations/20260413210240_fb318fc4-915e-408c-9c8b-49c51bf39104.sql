
-- 1. Create permissoes_padrao table
CREATE TABLE IF NOT EXISTS analytics.permissoes_padrao (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  entidade_tipo text NOT NULL CHECK (entidade_tipo IN ('time', 'role')),
  entidade_id bigint NOT NULL,
  permissao text NOT NULL,
  escopo text NOT NULL DEFAULT 'todos',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entidade_tipo, entidade_id, permissao)
);

-- 2. Drop old RPCs that were wrongly implemented
DROP FUNCTION IF EXISTS analytics.get_default_permissions_by_entity(text, bigint);
DROP FUNCTION IF EXISTS analytics.set_default_permissions(text, bigint, jsonb);
DROP FUNCTION IF EXISTS analytics.get_user_custom_permissions(bigint);
DROP FUNCTION IF EXISTS analytics.set_user_permissions(bigint, jsonb);

-- Also drop public wrappers
DROP FUNCTION IF EXISTS public.get_default_permissions_by_entity(text, integer);
DROP FUNCTION IF EXISTS public.set_default_permissions(text, integer, jsonb);
DROP FUNCTION IF EXISTS public.get_user_custom_permissions(integer);
DROP FUNCTION IF EXISTS public.set_user_permissions(integer, jsonb);

-- 3. Recreate get_default_permissions_by_entity using new table
CREATE OR REPLACE FUNCTION public.get_default_permissions_by_entity(
  p_entity_type text,
  p_entity_id integer
)
RETURNS TABLE(permissao text, escopo text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_usuario_id integer;
BEGIN
  PERFORM auth_check_autenticacao();
  
  RETURN QUERY
  SELECT pp.permissao, pp.escopo
  FROM analytics.permissoes_padrao pp
  WHERE pp.entidade_tipo = p_entity_type
    AND pp.entidade_id = p_entity_id::bigint;
END;
$$;

REVOKE ALL ON FUNCTION public.get_default_permissions_by_entity(text, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_default_permissions_by_entity(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_default_permissions_by_entity(text, integer) TO service_role;

-- 4. Recreate set_default_permissions using new table
CREATE OR REPLACE FUNCTION public.set_default_permissions(
  p_entity_type text,
  p_entity_id integer,
  p_permissions jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_usuario_id integer;
  v_perm jsonb;
BEGIN
  PERFORM auth_check_autenticacao();
  v_usuario_id := auth_get_usuario_id();
  PERFORM auth_check_permissao('admin.permissoes', v_usuario_id);

  -- Clear existing
  DELETE FROM analytics.permissoes_padrao
  WHERE entidade_tipo = p_entity_type
    AND entidade_id = p_entity_id::bigint;

  -- Insert new
  FOR v_perm IN SELECT * FROM jsonb_array_elements(p_permissions)
  LOOP
    INSERT INTO analytics.permissoes_padrao (entidade_tipo, entidade_id, permissao, escopo)
    VALUES (
      p_entity_type,
      p_entity_id::bigint,
      v_perm->>'permissao',
      COALESCE(v_perm->>'escopo', 'todos')
    );
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.set_default_permissions(text, integer, jsonb) FROM anon;
GRANT EXECUTE ON FUNCTION public.set_default_permissions(text, integer, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_default_permissions(text, integer, jsonb) TO service_role;

-- 5. Create upsert_role RPC
CREATE OR REPLACE FUNCTION public.upsert_role(
  p_id integer DEFAULT NULL,
  p_nome text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_usuario_id integer;
  v_id integer;
BEGIN
  PERFORM auth_check_autenticacao();
  v_usuario_id := auth_get_usuario_id();
  PERFORM auth_check_permissao('admin.funcoes', v_usuario_id);

  IF p_id IS NOT NULL AND p_id > 0 THEN
    UPDATE analytics.roles SET nome = p_nome WHERE id = p_id;
    v_id := p_id;
  ELSE
    INSERT INTO analytics.roles (nome) VALUES (p_nome) RETURNING id INTO v_id;
  END IF;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_role(integer, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.upsert_role(integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_role(integer, text) TO service_role;

-- 6. Create delete_role RPC
CREATE OR REPLACE FUNCTION public.delete_role(p_id integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_usuario_id integer;
BEGIN
  PERFORM auth_check_autenticacao();
  v_usuario_id := auth_get_usuario_id();
  PERFORM auth_check_permissao('admin.funcoes', v_usuario_id);

  -- Nullify role_id on users with this role
  UPDATE analytics.usuarios SET role_id = NULL WHERE role_id = p_id;
  
  -- Delete default permissions for this role
  DELETE FROM analytics.permissoes_padrao WHERE entidade_tipo = 'role' AND entidade_id = p_id::bigint;
  
  -- Delete the role
  DELETE FROM analytics.roles WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_role(integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.delete_role(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_role(integer) TO service_role;
