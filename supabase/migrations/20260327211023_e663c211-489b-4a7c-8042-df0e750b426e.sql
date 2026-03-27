CREATE OR REPLACE FUNCTION public.get_atendimento_data(start_date text, end_date text)
RETURNS TABLE(
  leads_total bigint,
  bant_total bigint,
  ra_total bigint,
  rr_total bigint,
  noshow_total bigint,
  won_total bigint,
  bant_com_ra bigint,
  bant_sem_ra bigint,
  avg_lead_to_ra_hours numeric,
  avg_lead_to_won_days numeric,
  avg_lead_to_bant_hours numeric
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    (SELECT count(*) FROM analytics.leads_formulario 
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date||'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.bant 
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date||'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao_agendada 
     WHERE agendada_para >= start_date::timestamptz AND agendada_para <= (end_date||'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao 
     WHERE data_realizada >= start_date::timestamptz AND data_realizada <= (end_date||'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.noshow 
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date||'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.wons 
     WHERE data_won >= start_date::timestamptz AND data_won <= (end_date||'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.bant b
     WHERE b.created_at >= start_date::timestamptz AND b.created_at <= (end_date||'T23:59:59')::timestamptz
       AND EXISTS (SELECT 1 FROM analytics.reuniao_agendada ra WHERE ra.lead_id = b.lead_id)),
    (SELECT count(*) FROM analytics.bant b
     WHERE b.created_at >= start_date::timestamptz AND b.created_at <= (end_date||'T23:59:59')::timestamptz
       AND NOT EXISTS (SELECT 1 FROM analytics.reuniao_agendada ra WHERE ra.lead_id = b.lead_id)),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (ra.agendada_para - lf.created_at)) / 3600)::numeric, 1), 0)
     FROM analytics.reuniao_agendada ra
     JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = ra.lead_id
     WHERE ra.agendada_para >= start_date::timestamptz AND ra.agendada_para <= (end_date||'T23:59:59')::timestamptz),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (w.data_won - lf.created_at)) / 86400)::numeric, 1), 0)
     FROM analytics.wons w
     JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = w.lead_number
     WHERE w.data_won >= start_date::timestamptz AND w.data_won <= (end_date||'T23:59:59')::timestamptz),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (b.created_at - lf.created_at)) / 3600)::numeric, 1), 0)
     FROM analytics.bant b
     JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = b.lead_id
     WHERE b.created_at >= start_date::timestamptz AND b.created_at <= (end_date||'T23:59:59')::timestamptz)
$$;