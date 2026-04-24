DROP FUNCTION IF EXISTS analytics.get_lost_outcomes();
DROP FUNCTION IF EXISTS public.get_lost_outcomes();

CREATE OR REPLACE FUNCTION public.get_lost_outcomes()
RETURNS TABLE(id bigint, nome text, nutshell_id bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, analytics
AS $$
BEGIN
  PERFORM public.auth_check_autenticacao();
  RETURN QUERY
  SELECT
    o.id::bigint,
    btrim(regexp_replace(o.descricao, '^\s*\[CLOSER\]\s*', '', 'i')) AS nome,
    o.nutshell_id::bigint
  FROM analytics.nutshell_outcomes o
  WHERE o.id IN (11, 12, 13, 17, 18)
  ORDER BY o.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_lost_outcomes() TO authenticated;