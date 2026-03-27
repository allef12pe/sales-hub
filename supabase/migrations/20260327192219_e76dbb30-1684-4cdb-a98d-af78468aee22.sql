CREATE OR REPLACE FUNCTION public.get_funnel_data(start_date text, end_date text)
RETURNS TABLE(leads bigint, mql bigint, sql_count bigint, ra bigint, rr bigint, won bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= start_date::timestamptz
       AND created_at <= (end_date || 'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= start_date::timestamptz
       AND created_at <= (end_date || 'T23:59:59')::timestamptz
       AND (
         faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL',
           '500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES',
           '25 A 50 MILHOES','+50 MILHOES')
         OR (possui100k = true AND step_submitted IN (2, 3))
       )),
    (SELECT count(*) FROM analytics.reuniao_agendada
     WHERE agendada_para >= start_date::timestamptz
       AND agendada_para <= (end_date || 'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao_agendada
     WHERE agendada_para >= start_date::timestamptz
       AND agendada_para <= (end_date || 'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.reuniao
     WHERE data_realizada >= start_date::timestamptz
       AND data_realizada <= (end_date || 'T23:59:59')::timestamptz),
    (SELECT count(*) FROM analytics.wons
     WHERE data_won >= start_date::timestamptz
       AND data_won <= (end_date || 'T23:59:59')::timestamptz)
$$;