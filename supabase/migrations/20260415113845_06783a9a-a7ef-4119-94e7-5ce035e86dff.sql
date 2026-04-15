DROP FUNCTION IF EXISTS public.link_auth_user(uuid, text, text, text);

CREATE OR REPLACE FUNCTION public.link_auth_user(p_auth_id uuid, p_email text, p_nome text, p_photo text)
RETURNS TABLE(id bigint, nutshell_id bigint, nome text, email text, funcao text, photo_url text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Try to link auth_id to existing record by email
  UPDATE analytics.usuarios
  SET auth_id = p_auth_id,
      foto_url = COALESCE(analytics.usuarios.foto_url, p_photo)
  WHERE lower(analytics.usuarios.email) = lower(p_email)
    AND analytics.usuarios.auth_id IS NULL;

  -- Return existing record
  RETURN QUERY
  SELECT u.id, u.nutshell_id, u.nome::text, u.email::text, COALESCE(r.nome, '')::text AS funcao, u.foto_url::text AS photo_url
  FROM analytics.usuarios u
  LEFT JOIN analytics.roles r ON r.id = u.role_id
  WHERE lower(u.email) = lower(p_email)
  LIMIT 1;

  IF FOUND THEN RETURN; END IF;

  -- If not found, create new record
  RETURN QUERY
  INSERT INTO analytics.usuarios (nome, email, foto_url, auth_id, ativo, deletado)
  VALUES (p_nome, p_email, p_photo, p_auth_id, true, false)
  RETURNING
    analytics.usuarios.id,
    analytics.usuarios.nutshell_id,
    analytics.usuarios.nome::text,
    analytics.usuarios.email::text,
    ''::text AS funcao,
    analytics.usuarios.foto_url::text AS photo_url;
END;
$$;