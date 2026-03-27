
-- 1. get_leads_summary
CREATE OR REPLACE FUNCTION public.get_leads_summary(start_date text, end_date text)
RETURNS TABLE(total bigint, descarte bigint, mql1 bigint, mql2 bigint, mql3 bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    count(*)::bigint as total,
    count(*) FILTER (WHERE
      (faturamento IS NULL OR faturamento IN ('NAO TEM', '- 30 MIL', '30 A 50 MIL'))
      AND (possui100k IS NULL OR possui100k = false)
    )::bigint as descarte,
    count(*) FILTER (WHERE faturamento IN (
      '50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
      '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
      '25 A 50 MILHOES','+50 MILHOES'
    ))::bigint as mql1,
    count(*) FILTER (WHERE possui100k = true AND step_submitted = 2)::bigint as mql2,
    count(*) FILTER (WHERE possui100k = true AND step_submitted = 3)::bigint as mql3
  FROM analytics.leads_formulario
  WHERE created_at >= start_date::timestamptz
    AND created_at <= (end_date || 'T23:59:59')::timestamptz;
$$;

-- 2. get_leads_by_date
CREATE OR REPLACE FUNCTION public.get_leads_by_date(start_date text, end_date text)
RETURNS TABLE(date date, total bigint, mql1 bigint, mql2 bigint, mql3 bigint, descarte bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    created_at::date as date,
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
  WHERE created_at >= start_date::timestamptz
    AND created_at <= (end_date || 'T23:59:59')::timestamptz
  GROUP BY created_at::date
  ORDER BY date;
$$;

-- 3. get_leads_by_hour
CREATE OR REPLACE FUNCTION public.get_leads_by_hour(start_date text, end_date text)
RETURNS TABLE(hour int, count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    extract(hour from created_at)::int as hour,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= start_date::timestamptz
    AND created_at <= (end_date || 'T23:59:59')::timestamptz
  GROUP BY hour
  ORDER BY hour;
$$;

-- 4. get_leads_by_faturamento
CREATE OR REPLACE FUNCTION public.get_leads_by_faturamento(start_date text, end_date text)
RETURNS TABLE(faturamento text, count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    COALESCE(faturamento, 'SEM INFO') as faturamento,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= start_date::timestamptz
    AND created_at <= (end_date || 'T23:59:59')::timestamptz
  GROUP BY COALESCE(faturamento, 'SEM INFO')
  ORDER BY count DESC;
$$;

-- 5. get_leads_top_campaigns
CREATE OR REPLACE FUNCTION public.get_leads_top_campaigns(start_date text, end_date text)
RETURNS TABLE(campaign text, count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    COALESCE(campaign, 'Sem Campanha') as campaign,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= start_date::timestamptz
    AND created_at <= (end_date || 'T23:59:59')::timestamptz
    AND faturamento IN (
      '50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
      '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
      '25 A 50 MILHOES','+50 MILHOES'
    )
  GROUP BY COALESCE(campaign, 'Sem Campanha')
  ORDER BY count DESC
  LIMIT 10;
$$;
