
-- 1) Verifica autenticação; service_role passa direto
CREATE OR REPLACE FUNCTION public.auth_check_autenticacao()
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  -- service_role bypasses
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN;
  END IF;
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;
END;
$$;

-- 2) Mapeia auth.uid() → analytics.usuarios.id
CREATE OR REPLACE FUNCTION public.auth_get_usuario_id()
RETURNS bigint
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_id bigint;
BEGIN
  -- service_role: return 0 (bypass)
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN 0;
  END IF;

  SELECT u.id INTO v_id
  FROM analytics.usuarios u
  JOIN analytics.auth_user_map m ON m.usuario_id = u.id
  WHERE m.auth_id = auth.uid()
  LIMIT 1;

  IF v_id IS NULL THEN
    -- Fallback: try matching by email
    SELECT u.id INTO v_id
    FROM analytics.usuarios u
    WHERE LOWER(u.email) = LOWER((SELECT email FROM auth.users WHERE id = auth.uid()))
    LIMIT 1;
  END IF;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não encontrado no analytics';
  END IF;

  RETURN v_id;
END;
$$;

-- 3) Verifica permissão; Admin (role_id=3) e service_role bypassam
CREATE OR REPLACE FUNCTION public.auth_check_permissao(p_permissao text, p_usuario_id bigint)
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_role_id bigint;
  v_has boolean;
BEGIN
  -- service_role bypasses
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN;
  END IF;
  -- p_usuario_id = 0 means service_role already set it
  IF p_usuario_id = 0 THEN
    RETURN;
  END IF;

  -- Admin bypasses
  SELECT role_id INTO v_role_id FROM analytics.usuarios WHERE id = p_usuario_id;
  IF v_role_id = 3 THEN
    RETURN;
  END IF;

  -- Check permissao table
  SELECT EXISTS(
    SELECT 1 FROM analytics.usuarios_permissoes up
    JOIN analytics.permissoes p ON p.id = up.permissao_id
    WHERE up.usuario_id = p_usuario_id
      AND p.nome = p_permissao
  ) INTO v_has;

  IF NOT v_has THEN
    -- Check role-based permission
    SELECT EXISTS(
      SELECT 1 FROM analytics.usuarios_permissoes up
      JOIN analytics.permissoes p ON p.id = up.permissao_id
      WHERE up.role_id = v_role_id
        AND p.nome = p_permissao
    ) INTO v_has;
  END IF;

  IF NOT v_has THEN
    RAISE EXCEPTION 'Permissão negada: %', p_permissao;
  END IF;
END;
$$;

-- Grant
GRANT EXECUTE ON FUNCTION public.auth_check_autenticacao() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.auth_get_usuario_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.auth_check_permissao(text, bigint) TO authenticated, service_role;
