
-- 1. get_funnel_data
CREATE OR REPLACE FUNCTION public.get_funnel_data(start_date text, end_date text)
 RETURNS TABLE(leads bigint, mql bigint, sql_count bigint, ra bigint, rr bigint, won bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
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
$function$;

-- 2. get_atendimento_data
CREATE OR REPLACE FUNCTION public.get_atendimento_data(start_date text, end_date text)
 RETURNS TABLE(leads_total bigint, bant_total bigint, ra_total bigint, rr_total bigint, noshow_total bigint, won_total bigint, bant_com_ra bigint, bant_sem_ra bigint, avg_lead_to_ra_hours numeric, avg_lead_to_won_days numeric, avg_lead_to_bant_hours numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    (SELECT count(*) FROM analytics.leads_formulario 
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.bant 
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao_agendada 
     WHERE agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz AND agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao 
     WHERE data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz AND data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.noshow 
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.wons 
     WHERE data_won >= (start_date || 'T00:00:00-03:00')::timestamptz AND data_won <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.bant b
     WHERE b.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND EXISTS (SELECT 1 FROM analytics.reuniao_agendada ra WHERE ra.lead_id = b.lead_id)),
    (SELECT count(*) FROM analytics.bant b
     WHERE b.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND NOT EXISTS (SELECT 1 FROM analytics.reuniao_agendada ra WHERE ra.lead_id = b.lead_id)),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (ra.agendada_para - lf.created_at)) / 86400)::numeric, 1), 0)
     FROM analytics.leads_formulario lf
     JOIN analytics.reuniao_agendada ra ON lf.nutshell_lead_id = ra.lead_id
     WHERE ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND ra.agendada_para >= lf.created_at),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (w.data_won - lf.created_at)) / 86400)::numeric, 1), 0)
     FROM analytics.leads_formulario lf
     JOIN analytics.wons w ON lf.nutshell_lead_id = w.lead_id::bigint
     WHERE w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND w.data_won >= lf.created_at),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (b.logado_em - lf.created_at)) / 86400)::numeric, 1), 0)
     FROM analytics.leads_formulario lf
     JOIN analytics.bant b ON lf.nutshell_lead_id = b.lead_id
     WHERE b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND b.logado_em >= lf.created_at)
$function$;

-- 3. get_custos_data
CREATE OR REPLACE FUNCTION public.get_custos_data(start_date text, end_date text)
 RETURNS TABLE(faturamento_total numeric, faturamento_liquido numeric, faturamento_black numeric, faturamento_xp numeric, won_count bigint, won_count_black bigint, won_count_xp bigint, meta_global numeric, leads_total bigint, mql1_count bigint, mql2_count bigint, mql3_count bigint, descarte_count bigint, ra_total bigint, rr_total bigint, noshow_total bigint, ticket_fat_total numeric, ticket_fat_black numeric, ticket_fat_xp numeric, ticket_count_total bigint, ticket_count_black bigint, ticket_count_xp bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH valid_wons AS (
    SELECT w.valor, w.produto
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
  ),
  ticket_wons AS (
    SELECT w.valor, w.produto
    FROM analytics.wons w
    WHERE w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
      AND (w.sinal IS NULL OR w.sinal = false)
      AND w.valor > 0
  )
  SELECT
    COALESCE(SUM(v.valor) FILTER (WHERE v.valor > 0), 0)::numeric AS faturamento_total,
    COALESCE(SUM(v.valor), 0)::numeric AS faturamento_liquido,
    COALESCE(SUM(v.valor) FILTER (WHERE upper(v.produto) = 'BLACK'), 0)::numeric AS faturamento_black,
    COALESCE(SUM(v.valor) FILTER (WHERE upper(v.produto) = 'XP'), 0)::numeric AS faturamento_xp,
    (SELECT COUNT(*) FROM valid_wons)::bigint AS won_count,
    (SELECT COUNT(*) FILTER (WHERE upper(produto) = 'BLACK') FROM valid_wons)::bigint AS won_count_black,
    (SELECT COUNT(*) FILTER (WHERE upper(produto) = 'XP') FROM valid_wons)::bigint AS won_count_xp,
    (SELECT COALESCE(dc.meta_global, 0) FROM public.dashboard_campaigns dc LIMIT 1)::numeric AS meta_global,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint AS leads_total,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL','500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES','25 A 50 MILHOES','+50 MILHOES'))::bigint AS mql1_count,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND possui100k = true AND step_submitted = 2)::bigint AS mql2_count,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND possui100k = true AND step_submitted = 3)::bigint AS mql3_count,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (faturamento IS NULL OR faturamento IN ('NAO TEM', '- 30 MIL', '30 A 50 MIL'))
       AND (possui100k IS NULL OR possui100k = false))::bigint AS descarte_count,
    (SELECT count(*) FROM analytics.reuniao_agendada
     WHERE agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz AND agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint AS ra_total,
    (SELECT count(*) FROM analytics.reuniao
     WHERE data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz AND data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint AS rr_total,
    (SELECT count(*) FROM analytics.noshow
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint AS noshow_total,
    COALESCE((SELECT SUM(t.valor) FROM ticket_wons t), 0)::numeric AS ticket_fat_total,
    COALESCE((SELECT SUM(t.valor) FILTER (WHERE upper(t.produto) = 'BLACK') FROM ticket_wons t), 0)::numeric AS ticket_fat_black,
    COALESCE((SELECT SUM(t.valor) FILTER (WHERE upper(t.produto) = 'XP') FROM ticket_wons t), 0)::numeric AS ticket_fat_xp,
    (SELECT COUNT(*) FROM ticket_wons)::bigint AS ticket_count_total,
    (SELECT COUNT(*) FILTER (WHERE upper(produto) = 'BLACK') FROM ticket_wons)::bigint AS ticket_count_black,
    (SELECT COUNT(*) FILTER (WHERE upper(produto) = 'XP') FROM ticket_wons)::bigint AS ticket_count_xp
  FROM valid_wons v;
$function$;

-- 4. get_custos_by_date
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
    WHERE w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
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
    WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    GROUP BY created_at::date
  ),
  noshow_by_date AS (
    SELECT created_at::date AS d, COUNT(*) AS cnt
    FROM analytics.noshow
    WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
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

-- 5. get_leads_summary
CREATE OR REPLACE FUNCTION public.get_leads_summary(start_date text, end_date text)
 RETURNS TABLE(total bigint, descarte bigint, mql1 bigint, mql2 bigint, mql3 bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz;
$function$;

-- 6. get_leads_by_date
CREATE OR REPLACE FUNCTION public.get_leads_by_date(start_date text, end_date text)
 RETURNS TABLE(date date, total bigint, mql1 bigint, mql2 bigint, mql3 bigint, descarte bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
  GROUP BY created_at::date
  ORDER BY date;
$function$;

-- 7. get_leads_by_hour (also converts hour extraction to BRT)
CREATE OR REPLACE FUNCTION public.get_leads_by_hour(start_date text, end_date text)
 RETURNS TABLE(hour integer, count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    extract(hour from created_at AT TIME ZONE 'America/Sao_Paulo')::int as hour,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
  GROUP BY hour
  ORDER BY hour;
$function$;

-- 8. get_leads_by_faturamento
CREATE OR REPLACE FUNCTION public.get_leads_by_faturamento(start_date text, end_date text)
 RETURNS TABLE(faturamento text, count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    COALESCE(faturamento, 'SEM INFO') as faturamento,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
  GROUP BY COALESCE(faturamento, 'SEM INFO')
  ORDER BY count DESC;
$function$;

-- 9. get_leads_top_campaigns
CREATE OR REPLACE FUNCTION public.get_leads_top_campaigns(start_date text, end_date text)
 RETURNS TABLE(campaign text, count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    COALESCE(campaign, 'Sem Campanha') as campaign,
    count(*)::bigint as count
  FROM analytics.leads_formulario
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND faturamento IN (
      '50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
      '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
      '25 A 50 MILHOES','+50 MILHOES'
    )
  GROUP BY COALESCE(campaign, 'Sem Campanha')
  ORDER BY count DESC
  LIMIT 10;
$function$;

-- 10. get_leads_by_campaign_classified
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
  WHERE lf.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND lf.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
  GROUP BY COALESCE(lf.campaign, 'Sem Campanha')
  ORDER BY total DESC;
$function$;

-- 11. get_closer_wons
CREATE OR REPLACE FUNCTION public.get_closer_wons(closer_ids integer[], start_date text, end_date text)
 RETURNS TABLE(closer_id integer, valor numeric, created_at timestamp with time zone, data_won timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT w.closer_id, w.valor, w.created_at, COALESCE(w.data_won, w.created_at) as data_won
  FROM analytics.wons w
  WHERE w.closer_id = ANY(closer_ids)
    AND COALESCE(w.data_won, w.created_at) >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND COALESCE(w.data_won, w.created_at) <= (end_date || 'T23:59:59-03:00')::timestamptz
$function$;
