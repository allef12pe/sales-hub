
CREATE OR REPLACE FUNCTION public.auth_check_permissao(p_permissao text, p_usuario_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id bigint;
  v_has boolean := false;
BEGIN
  -- Admin (role_id = 3) bypasses all permission checks
  SELECT u.role_id INTO v_role_id
  FROM analytics.usuarios u
  WHERE u.id = p_usuario_id;

  IF v_role_id = 3 THEN
    RETURN;
  END IF;

  -- Check user-specific permission
  SELECT EXISTS(
    SELECT 1 FROM analytics.usuarios_permissoes up
    WHERE up.usuario_id = p_usuario_id
      AND up.permissao = p_permissao
  ) INTO v_has;

  IF v_has THEN RETURN; END IF;

  -- Check role-based permission
  IF v_role_id IS NOT NULL THEN
    SELECT EXISTS(
      SELECT 1 FROM analytics.usuarios_permissoes up
      WHERE up.role_id = v_role_id
        AND up.usuario_id IS NULL
        AND up.permissao = p_permissao
    ) INTO v_has;
  END IF;

  IF v_has THEN RETURN; END IF;

  RAISE EXCEPTION 'Permissão negada: %', p_permissao;
END;
$$;
