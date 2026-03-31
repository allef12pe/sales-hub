DROP FUNCTION IF EXISTS public.get_atendimento_data(text, text, integer);

CREATE OR REPLACE FUNCTION public.get_atendimento_data(start_date text, end_date text, p_sdr_nutshell_ids integer[] DEFAULT NULL)
 RETURNS TABLE(leads_total bigint, bant_total bigint, ra_total bigint, rr_total bigint, noshow_total bigint, won_total bigint, bant_com_ra bigint, bant_sem_ra bigint, avg_lead_to_ra_hours numeric, avg_lead_to_won_days numeric, avg_lead_to_bant_hours numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT
    (SELECT count(*) FROM analytics.leads_formulario 
     WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_sdr_nutshell_ids IS NULL OR sdr_id = ANY(p_sdr_nutshell_ids))),
    (SELECT count(*) FROM analytics.bant 
     WHERE logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_sdr_nutshell_ids IS NULL OR sdr_id = ANY(p_sdr_nutshell_ids))),
    (SELECT count(*) FROM analytics.reuniao_agendada 
     WHERE agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz AND agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_sdr_nutshell_ids IS NULL OR sdr_id = ANY(p_sdr_nutshell_ids))),
    (SELECT count(*) FROM analytics.reuniao 
     WHERE data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz AND data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_sdr_nutshell_ids IS NULL OR sdr_id = ANY(p_sdr_nutshell_ids))),
    (SELECT count(*) FROM analytics.noshow 
     WHERE logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_sdr_nutshell_ids IS NULL OR sdr_id = ANY(p_sdr_nutshell_ids))),
    (SELECT count(*) FROM analytics.wons 
     WHERE data_won >= (start_date || 'T00:00:00-03:00')::timestamptz AND data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_sdr_nutshell_ids IS NULL OR sdr_id = ANY(p_sdr_nutshell_ids))),
    (SELECT count(*) FROM analytics.bant b
     WHERE b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_sdr_nutshell_ids IS NULL OR b.sdr_id = ANY(p_sdr_nutshell_ids))
       AND EXISTS (SELECT 1 FROM analytics.reuniao_agendada ra WHERE ra.lead_id = b.lead_id)),
    (SELECT count(*) FROM analytics.bant b
     WHERE b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_sdr_nutshell_ids IS NULL OR b.sdr_id = ANY(p_sdr_nutshell_ids))
       AND NOT EXISTS (SELECT 1 FROM analytics.reuniao_agendada ra WHERE ra.lead_id = b.lead_id)),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (ra.agendada_para - lf.created_at)) / 86400)::numeric, 1), 0)
     FROM analytics.leads_formulario lf
     JOIN analytics.reuniao_agendada ra ON lf.nutshell_lead_id = ra.lead_id
     WHERE ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND ra.agendada_para >= lf.created_at
       AND (p_sdr_nutshell_ids IS NULL OR ra.sdr_id = ANY(p_sdr_nutshell_ids))),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (w.data_won - lf.created_at)) / 86400)::numeric, 1), 0)
     FROM analytics.leads_formulario lf
     JOIN analytics.wons w ON lf.nutshell_lead_id = w.lead_id::bigint
     WHERE w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND w.data_won >= lf.created_at
       AND (p_sdr_nutshell_ids IS NULL OR w.sdr_id = ANY(p_sdr_nutshell_ids))),
    (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (b.logado_em - lf.created_at)) / 86400)::numeric, 1), 0)
     FROM analytics.leads_formulario lf
     JOIN analytics.bant b ON lf.nutshell_lead_id = b.lead_id
     WHERE b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND b.logado_em >= lf.created_at
       AND (p_sdr_nutshell_ids IS NULL OR b.sdr_id = ANY(p_sdr_nutshell_ids)))
$$;