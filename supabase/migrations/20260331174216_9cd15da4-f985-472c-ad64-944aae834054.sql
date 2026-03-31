
CREATE OR REPLACE FUNCTION public.get_leads_summary(start_date text, end_date text, p_campaign text DEFAULT NULL, p_source text DEFAULT NULL)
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
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_campaign IS NULL OR campaign = p_campaign)
    AND (p_source IS NULL OR source = p_source);
$$;

CREATE OR REPLACE FUNCTION public.get_leads_by_date(start_date text, end_date text, p_campaign text DEFAULT NULL, p_source text DEFAULT NULL)
 RETURNS TABLE(date date, total bigint, mql1 bigint, mql2 bigint, mql3 bigint, descarte bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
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
    AND (p_campaign IS NULL OR campaign = p_campaign)
    AND (p_source IS NULL OR source = p_source)
  GROUP BY (created_at AT TIME ZONE 'America/Sao_Paulo')::date
  ORDER BY date;
$$;

CREATE OR REPLACE FUNCTION public.get_leads_by_hour(start_date text, end_date text, p_campaign text DEFAULT NULL, p_source text DEFAULT NULL)
 RETURNS TABLE(hour integer, count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT
    extract(hour from created_at AT TIME ZONE 'America/Sao_Paulo')::int as hour,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_campaign IS NULL OR campaign = p_campaign)
    AND (p_source IS NULL OR source = p_source)
  GROUP BY hour
  ORDER BY hour;
$$;

CREATE OR REPLACE FUNCTION public.get_leads_by_faturamento(start_date text, end_date text, p_campaign text DEFAULT NULL, p_source text DEFAULT NULL)
 RETURNS TABLE(faturamento text, count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT
    COALESCE(faturamento, 'SEM INFO') as faturamento,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_campaign IS NULL OR campaign = p_campaign)
    AND (p_source IS NULL OR source = p_source)
  GROUP BY COALESCE(faturamento, 'SEM INFO')
  ORDER BY count DESC;
$$;

CREATE OR REPLACE FUNCTION public.get_leads_top_campaigns(start_date text, end_date text, p_campaign text DEFAULT NULL, p_source text DEFAULT NULL)
 RETURNS TABLE(campaign text, count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT
    COALESCE(campaign, 'Sem Campanha') as campaign,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_campaign IS NULL OR campaign = p_campaign)
    AND (p_source IS NULL OR source = p_source)
    AND faturamento IN (
      '50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
      '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
      '25 A 50 MILHOES','+50 MILHOES'
    )
  GROUP BY COALESCE(campaign, 'Sem Campanha')
  ORDER BY count DESC
  LIMIT 10;
$$;

CREATE OR REPLACE FUNCTION public.get_funnel_data(start_date text, end_date text, p_campaign text DEFAULT NULL, p_source text DEFAULT NULL)
 RETURNS TABLE(leads bigint, mql bigint, sql_count bigint, ra bigint, rr bigint, won bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_campaign IS NULL OR campaign = p_campaign)
       AND (p_source IS NULL OR source = p_source)),
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_campaign IS NULL OR campaign = p_campaign)
       AND (p_source IS NULL OR source = p_source)
       AND (
         faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
           '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
           '25 A 50 MILHOES','+50 MILHOES')
         OR (possui100k = true AND step_submitted IN (2, 3))
       )),
    (SELECT count(*) FROM analytics.reuniao_agendada
     WHERE agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao_agendada
     WHERE agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao
     WHERE data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.wons
     WHERE data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND data_won <= (end_date || 'T23:59:59-03:00')::timestamptz)
$$;
