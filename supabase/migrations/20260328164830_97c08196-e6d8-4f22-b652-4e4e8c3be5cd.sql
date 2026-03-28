CREATE OR REPLACE FUNCTION public.get_leads_by_campaign_classified(start_date text, end_date text)
 RETURNS TABLE(campaign text, mql1 bigint, mql2 bigint, mql3 bigint, desqualificado bigint, total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    COALESCE(lf.campaign, 'Sem Campanha') AS campaign,
    count(*) FILTER (WHERE lf.faturamento IN (
      '50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
      '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
      '25 A 50 MILHOES','+50 MILHOES'
    ))::bigint AS mql1,
    count(*) FILTER (WHERE lf.possui100k = true AND lf.step_submitted = 2)::bigint AS mql2,
    count(*) FILTER (WHERE lf.possui100k = true AND lf.step_submitted = 3)::bigint AS mql3,
    count(*) FILTER (WHERE
      (lf.faturamento IS NULL OR lf.faturamento IN ('NAO TEM', '- 30 MIL', '30 A 50 MIL'))
      AND (lf.possui100k IS NULL OR lf.possui100k = false)
    )::bigint AS desqualificado,
    count(*)::bigint AS total
  FROM analytics.leads_formulario lf
  WHERE lf.created_at >= start_date::timestamptz
    AND lf.created_at <= (end_date || 'T23:59:59')::timestamptz
  GROUP BY COALESCE(lf.campaign, 'Sem Campanha')
  ORDER BY total DESC;
$function$;