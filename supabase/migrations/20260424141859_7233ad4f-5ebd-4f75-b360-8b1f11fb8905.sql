CREATE OR REPLACE FUNCTION analytics.get_lost_outcomes()
RETURNS TABLE(id bigint, nome text, nutshell_id bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics, public
AS $$
BEGIN
  PERFORM public.auth_check_autenticacao();
  RETURN QUERY
  SELECT o.id::bigint, o.nome::text, o.nutshell_id::bigint
  FROM analytics.nutshell_outcomes o
  WHERE o.id IN (11, 12, 13, 17, 18)
  ORDER BY o.nome;
END;
$$;

GRANT EXECUTE ON FUNCTION analytics.get_lost_outcomes() TO authenticated;