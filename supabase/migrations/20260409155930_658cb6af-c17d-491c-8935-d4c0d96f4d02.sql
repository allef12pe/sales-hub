CREATE OR REPLACE FUNCTION public.get_time_membros()
RETURNS TABLE(usuario_id bigint, time_id bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT tm.usuario_id, tm.time_id
  FROM analytics.time_membros tm
  ORDER BY tm.usuario_id;
$$;