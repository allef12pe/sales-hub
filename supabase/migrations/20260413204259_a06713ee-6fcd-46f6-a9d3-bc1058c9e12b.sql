
-- Get default permissions for a team or role
CREATE OR REPLACE FUNCTION public.get_default_permissions_by_entity(
  p_entity_type text,
  p_entity_id bigint
)
RETURNS TABLE(permissao text, escopo text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  
  IF p_entity_type = 'time' THEN
    RETURN QUERY
      SELECT up.permissao::text, COALESCE(up.escopo, 'todos')::text
      FROM analytics.usuarios_permissoes up
      WHERE up.time_id = p_entity_id
        AND up.usuario_id IS NULL
        AND up.role_id IS NULL;
  ELSIF p_entity_type = 'role' THEN
    RETURN QUERY
      SELECT up.permissao::text, COALESCE(up.escopo, 'todos')::text
      FROM analytics.usuarios_permissoes up
      WHERE up.role_id = p_entity_id
        AND up.usuario_id IS NULL
        AND up.time_id IS NULL;
  END IF;
END;
$$;

-- Set default permissions for a team or role
CREATE OR REPLACE FUNCTION public.set_default_permissions(
  p_entity_type text,
  p_entity_id bigint,
  p_permissions jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_usuario_id bigint;
  v_perm jsonb;
BEGIN
  PERFORM auth_check_autenticacao();
  v_usuario_id := auth_get_usuario_id();
  PERFORM auth_check_permissao('usuario.editar', v_usuario_id);

  IF p_entity_type = 'time' THEN
    DELETE FROM analytics.usuarios_permissoes
    WHERE time_id = p_entity_id AND usuario_id IS NULL AND role_id IS NULL;
    
    FOR v_perm IN SELECT * FROM jsonb_array_elements(p_permissions)
    LOOP
      INSERT INTO analytics.usuarios_permissoes (time_id, permissao, escopo, usuario_id, role_id)
      VALUES (p_entity_id, v_perm->>'permissao', v_perm->>'escopo', NULL, NULL);
    END LOOP;
    
  ELSIF p_entity_type = 'role' THEN
    DELETE FROM analytics.usuarios_permissoes
    WHERE role_id = p_entity_id AND usuario_id IS NULL AND time_id IS NULL;
    
    FOR v_perm IN SELECT * FROM jsonb_array_elements(p_permissions)
    LOOP
      INSERT INTO analytics.usuarios_permissoes (role_id, permissao, escopo, usuario_id, time_id)
      VALUES (p_entity_id, v_perm->>'permissao', v_perm->>'escopo', NULL, NULL);
    END LOOP;
  END IF;
END;
$$;

-- Get custom permissions for a specific user
CREATE OR REPLACE FUNCTION public.get_user_custom_permissions(
  p_usuario_id bigint
)
RETURNS TABLE(permissao text, escopo text, relacao_tipo text, time_id bigint, role_id bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  
  RETURN QUERY
    SELECT up.permissao::text, 
           COALESCE(up.escopo, 'todos')::text,
           COALESCE(up.relacao_tipo, 'direto')::text,
           up.time_id::bigint,
           up.role_id::bigint
    FROM analytics.usuarios_permissoes up
    WHERE up.usuario_id = p_usuario_id;
END;
$$;

-- Set permissions for a specific user
CREATE OR REPLACE FUNCTION public.set_user_permissions(
  p_usuario_id bigint,
  p_permissions jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id bigint;
  v_perm jsonb;
BEGIN
  PERFORM auth_check_autenticacao();
  v_caller_id := auth_get_usuario_id();
  PERFORM auth_check_permissao('usuario.editar', v_caller_id);

  DELETE FROM analytics.usuarios_permissoes
  WHERE usuario_id = p_usuario_id;

  FOR v_perm IN SELECT * FROM jsonb_array_elements(p_permissions)
  LOOP
    INSERT INTO analytics.usuarios_permissoes (usuario_id, permissao, escopo, relacao_tipo, time_id, role_id)
    VALUES (
      p_usuario_id,
      v_perm->>'permissao',
      v_perm->>'escopo',
      COALESCE(v_perm->>'relacao_tipo', 'direto'),
      (v_perm->>'time_id')::bigint,
      (v_perm->>'role_id')::bigint
    );
  END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_default_permissions_by_entity(text, bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_default_permissions(text, bigint, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_custom_permissions(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_permissions(bigint, jsonb) TO authenticated;
