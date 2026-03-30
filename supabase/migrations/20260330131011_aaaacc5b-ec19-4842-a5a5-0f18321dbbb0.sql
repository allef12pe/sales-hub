
-- Fix get_atendimento_data: use logado_em for noshow
CREATE OR REPLACE FUNCTION public.get_atendimento_data(start_date text, end_date text)
 RETURNS TABLE(leads_total bigint, bant_total bigint, ra_total bigint, rr_total bigint, noshow_total bigint, won_total bigint, bant_com_ra bigint, bant_sem_ra bigint, avg_lead_to_ra_hours numeric, avg_lead_to_won_days numeric, avg_lead_to_bant_hours numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT
    (SELECT count(*) FROM analytics.leads_formulario 
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.bant 
     WHERE logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao_agendada 
     WHERE agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz AND agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao 
     WHERE data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz AND data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.noshow 
     WHERE logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.wons 
     WHERE data_won >= (start_date || 'T00:00:00-03:00')::timestamptz AND data_won <= (end_date || 'T23:59:59-03:00')::timestamptz),
    (SELECT count(*) FROM analytics.bant b
     WHERE b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND EXISTS (SELECT 1 FROM analytics.reuniao_agendada ra WHERE ra.lead_id = b.lead_id)),
    (SELECT count(*) FROM analytics.bant b
     WHERE b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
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
$$;

-- Fix get_custos_by_date: use logado_em for noshow
CREATE OR REPLACE FUNCTION public.get_custos_by_date(start_date text, end_date text)
 RETURNS TABLE(date date, won_count bigint, leads_count bigint, noshow_count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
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
    SELECT (logado_em AT TIME ZONE 'America/Sao_Paulo')::date AS d, COUNT(*) AS cnt
    FROM analytics.noshow
    WHERE logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
    GROUP BY (logado_em AT TIME ZONE 'America/Sao_Paulo')::date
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
$$;
