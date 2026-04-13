
-- Fix auth_get_usuario_id: use analytics.usuarios.auth_id directly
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
  WHERE u.auth_id = auth.uid()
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
