
CREATE OR REPLACE FUNCTION public.get_leads_distinct_sources()
RETURNS TABLE(source_id text, source_name text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT DISTINCT lf.source AS source_id, s.nome AS source_name
  FROM analytics.leads_formulario lf
  JOIN analytics.sources s ON lf.source = s.nutshell_id
  WHERE lf.source IS NOT NULL
  ORDER BY s.nome;
$$;

CREATE OR REPLACE FUNCTION public.get_leads_top_sources(start_date text, end_date text)
RETURNS TABLE(source text, count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT s.nome AS source, count(*)::bigint AS count
  FROM analytics.leads_formulario lf
  JOIN analytics.sources s ON lf.source = s.nutshell_id
  WHERE lf.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND lf.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND lf.faturamento IN (
      '50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
      '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
      '25 A 50 MILHOES','+50 MILHOES'
    )
  GROUP BY s.nome
  ORDER BY count DESC
  LIMIT 10;
$$;
