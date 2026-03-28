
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
    SELECT w.data_won::date AS d, COUNT(*) AS cnt
    FROM analytics.wons w
    WHERE w.data_won >= start_date::timestamptz
      AND w.data_won <= (end_date || 'T23:59:59')::timestamptz
      AND (
        (w.sinal IS NULL OR w.sinal = false)
        OR (w.sinal = true AND NOT EXISTS (
          SELECT 1 FROM analytics.wons w2
          WHERE w2.lead_id = w.lead_id AND (w2.sinal IS NULL OR w2.sinal = false)
        ))
      )
    GROUP BY w.data_won::date
  ),
  leads_by_date AS (
    SELECT created_at::date AS d, COUNT(*) AS cnt
    FROM analytics.leads_formulario
    WHERE created_at >= start_date::timestamptz
      AND created_at <= (end_date || 'T23:59:59')::timestamptz
    GROUP BY created_at::date
  ),
  noshow_by_date AS (
    SELECT created_at::date AS d, COUNT(*) AS cnt
    FROM analytics.noshow
    WHERE created_at >= start_date::timestamptz
      AND created_at <= (end_date || 'T23:59:59')::timestamptz
    GROUP BY created_at::date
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
