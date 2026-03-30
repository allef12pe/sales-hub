
-- Fix get_leads_by_date: group by BRT instead of UTC
DROP FUNCTION IF EXISTS public.get_leads_by_date(text, text);
CREATE OR REPLACE FUNCTION public.get_leads_by_date(start_date text, end_date text)
 RETURNS TABLE(date date, total bigint, mql1 bigint, mql2 bigint, mql3 bigint, descarte bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    (created_at AT TIME ZONE 'America/Sao_Paulo')::date as date,
    count(*)::bigint as total,
    count(*) FILTER (WHERE faturamento IN (
      '50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
      '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
      '25 A 50 MILHOES','+50 MILHOES'
    ))::bigint as mql1,
    count(*) FILTER (WHERE possui100k = true AND step_submitted = 2)::bigint as mql2,
    count(*) FILTER (WHERE possui100k = true AND step_submitted = 3)::bigint as mql3,
    count(*) FILTER (WHERE
      (faturamento IS NULL OR faturamento IN ('NAO TEM', '- 30 MIL', '30 A 50 MIL'))
      AND (possui100k IS NULL OR possui100k = false)
    )::bigint as descarte
  FROM analytics.leads_formulario
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
  GROUP BY (created_at AT TIME ZONE 'America/Sao_Paulo')::date
  ORDER BY date;
$function$;

-- Fix get_custos_by_date: group by BRT in all 3 CTEs
DROP FUNCTION IF EXISTS public.get_custos_by_date(text, text);
CREATE OR REPLACE FUNCTION public.get_custos_by_date(start_date text, end_date text)
 RETURNS TABLE(date date, won_count bigint, leads_count bigint, noshow_count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH dates AS (
    SELECT generate_series(start_date::date, end_date::date, '1 day'::interval)::date AS d
  ),
  wons_by_date AS (
    SELECT (w.data_won AT TIME ZONE 'America/Sao_Paulo')::date AS d, COUNT(*) AS cnt
    FROM analytics.wons w
    WHERE w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
      AND (
        (w.sinal IS NULL OR w.sinal = false)
        OR (w.sinal = true AND NOT EXISTS (
          SELECT 1 FROM analytics.wons w2
          WHERE w2.lead_id = w.lead_id AND (w2.sinal IS NULL OR w2.sinal = false)
        ))
      )
    GROUP BY (w.data_won AT TIME ZONE 'America/Sao_Paulo')::date
  ),
  leads_by_date AS (
    SELECT (created_at AT TIME ZONE 'America/Sao_Paulo')::date AS d, COUNT(*) AS cnt
    FROM analytics.leads_formulario
    WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    GROUP BY (created_at AT TIME ZONE 'America/Sao_Paulo')::date
  ),
  noshow_by_date AS (
    SELECT (created_at AT TIME ZONE 'America/Sao_Paulo')::date AS d, COUNT(*) AS cnt
    FROM analytics.noshow
    WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    GROUP BY (created_at AT TIME ZONE 'America/Sao_Paulo')::date
  )
  SELECT
    dates.d AS date,
    COALESCE(wb.cnt, 0)::bigint AS won_count,
    COALESCE(lb.cnt, 0)::bigint AS leads_count,
    COALESCE(nb.cnt, 0)::bigint AS noshow_count
  FROM dates
  LEFT JOIN wons_by_date wb ON wb.d = dates.d
  LEFT JOIN leads_by_date lb ON lb.d = dates.d
  LEFT JOIN noshow_by_date nb ON nb.d = dates.d
  ORDER BY dates.d;
$function$;
