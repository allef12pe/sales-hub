
-- Drop old 2-parameter overloads that cause PGRST203 ambiguity
DROP FUNCTION IF EXISTS public.get_leads_summary(text, text);
DROP FUNCTION IF EXISTS public.get_leads_by_date(text, text);
DROP FUNCTION IF EXISTS public.get_leads_by_hour(text, text);
DROP FUNCTION IF EXISTS public.get_leads_by_faturamento(text, text);
DROP FUNCTION IF EXISTS public.get_leads_top_campaigns(text, text);
DROP FUNCTION IF EXISTS public.get_funnel_data(text, text);

-- Recreate get_funnel_data with JOINs for dynamic campaign/source filtering on RA, RR, WON
CREATE OR REPLACE FUNCTION public.get_funnel_data(
  start_date text,
  end_date text,
  p_campaign text DEFAULT NULL,
  p_source text DEFAULT NULL
)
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
    (SELECT count(*) FROM analytics.reuniao_agendada ra
       JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = ra.lead_id
     WHERE ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_campaign IS NULL OR lf.campaign = p_campaign)
       AND (p_source IS NULL OR lf.source = p_source)),
    (SELECT count(*) FROM analytics.reuniao_agendada ra
       JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = ra.lead_id
     WHERE ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_campaign IS NULL OR lf.campaign = p_campaign)
       AND (p_source IS NULL OR lf.source = p_source)),
    (SELECT count(*) FROM analytics.reuniao r
       JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = r.lead_id
     WHERE r.data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND r.data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_campaign IS NULL OR lf.campaign = p_campaign)
       AND (p_source IS NULL OR lf.source = p_source)),
    (SELECT count(*) FROM analytics.wons w
       JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = w.lead_id::bigint
     WHERE w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
       AND (p_campaign IS NULL OR lf.campaign = p_campaign)
       AND (p_source IS NULL OR lf.source = p_source))
$$;
