
CREATE OR REPLACE FUNCTION public.get_permissoes_by_type(p_permissao text)
RETURNS TABLE(id bigint, usuario_id bigint, segmento_id bigint, time_id bigint, role_id bigint, escopo text, relacao_tipo text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    up.id,
    up.usuario_id,
    up.segmento_id,
    up.time_id,
    up.role_id,
    up.escopo::text,
    up.relacao_tipo::text
  FROM analytics.usuarios_permissoes up
  WHERE up.permissao = p_permissao
  ORDER BY up.usuario_id;
$$;
