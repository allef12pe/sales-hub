DROP FUNCTION IF EXISTS public.get_custos_data(text, text);

CREATE OR REPLACE FUNCTION public.get_custos_data(start_date text, end_date text)
 RETURNS TABLE(faturamento_total numeric, faturamento_liquido numeric, faturamento_black numeric, faturamento_xp numeric, won_count bigint, won_count_black bigint, won_count_xp bigint, meta_global numeric, leads_total bigint, mql1_count bigint, mql2_count bigint, mql3_count bigint, descarte_count bigint, ra_total bigint, rr_total bigint, noshow_total bigint, ticket_fat_total numeric, ticket_fat_black numeric, ticket_fat_xp numeric, ticket_count_total bigint, ticket_count_black bigint, ticket_count_xp bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH valid_wons AS (
    SELECT w.valor, w.produto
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
  ),
  ticket_wons AS (
    SELECT w.valor, w.produto
    FROM analytics.wons w
    WHERE w.data_won >= start_date::timestamptz
      AND w.data_won <= (end_date || 'T23:59:59')::timestamptz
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
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date || 'T23:59:59')::timestamptz)::bigint AS leads_total,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date || 'T23:59:59')::timestamptz
       AND faturamento IN ('50 A 100MIL','100 A 250 MIL','250 A 500 MIL','500 MIL A 1 MILHAO','1 A 5 MILHOES','5 A 25 MILHOES','25 A 50 MILHOES','+50 MILHOES'))::bigint AS mql1_count,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date || 'T23:59:59')::timestamptz
       AND possui100k = true AND step_submitted = 2)::bigint AS mql2_count,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date || 'T23:59:59')::timestamptz
       AND possui100k = true AND step_submitted = 3)::bigint AS mql3_count,
    (SELECT count(*) FROM analytics.leads_formulario
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date || 'T23:59:59')::timestamptz
       AND (faturamento IS NULL OR faturamento IN ('NAO TEM', '- 30 MIL', '30 A 50 MIL'))
       AND (possui100k IS NULL OR possui100k = false))::bigint AS descarte_count,
    (SELECT count(*) FROM analytics.reuniao_agendada
     WHERE agendada_para >= start_date::timestamptz AND agendada_para <= (end_date || 'T23:59:59')::timestamptz)::bigint AS ra_total,
    (SELECT count(*) FROM analytics.reuniao
     WHERE data_realizada >= start_date::timestamptz AND data_realizada <= (end_date || 'T23:59:59')::timestamptz)::bigint AS rr_total,
    (SELECT count(*) FROM analytics.noshow
     WHERE created_at >= start_date::timestamptz AND created_at <= (end_date || 'T23:59:59')::timestamptz)::bigint AS noshow_total,
    COALESCE((SELECT SUM(t.valor) FROM ticket_wons t), 0)::numeric AS ticket_fat_total,
    COALESCE((SELECT SUM(t.valor) FILTER (WHERE upper(t.produto) = 'BLACK') FROM ticket_wons t), 0)::numeric AS ticket_fat_black,
    COALESCE((SELECT SUM(t.valor) FILTER (WHERE upper(t.produto) = 'XP') FROM ticket_wons t), 0)::numeric AS ticket_fat_xp,
    (SELECT COUNT(*) FROM ticket_wons)::bigint AS ticket_count_total,
    (SELECT COUNT(*) FILTER (WHERE upper(produto) = 'BLACK') FROM ticket_wons)::bigint AS ticket_count_black,
    (SELECT COUNT(*) FILTER (WHERE upper(produto) = 'XP') FROM ticket_wons)::bigint AS ticket_count_xp
  FROM valid_wons v;
$function$;