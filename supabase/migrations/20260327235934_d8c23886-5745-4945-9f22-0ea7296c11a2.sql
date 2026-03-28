
CREATE OR REPLACE FUNCTION public.get_custos_data(start_date text, end_date text)
RETURNS TABLE(
  faturamento_total numeric,
  faturamento_black numeric,
  faturamento_xp numeric,
  won_count bigint,
  won_count_black bigint,
  won_count_xp bigint,
  meta_global numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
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
  )
  SELECT
    COALESCE(SUM(v.valor), 0)::numeric AS faturamento_total,
    COALESCE(SUM(v.valor) FILTER (WHERE upper(v.produto) = 'BLACK'), 0)::numeric AS faturamento_black,
    COALESCE(SUM(v.valor) FILTER (WHERE upper(v.produto) = 'XP'), 0)::numeric AS faturamento_xp,
    COUNT(*)::bigint AS won_count,
    COUNT(*) FILTER (WHERE upper(v.produto) = 'BLACK')::bigint AS won_count_black,
    COUNT(*) FILTER (WHERE upper(v.produto) = 'XP')::bigint AS won_count_xp,
    (SELECT COALESCE(dc.meta_global, 0) FROM public.dashboard_campaigns dc LIMIT 1)::numeric AS meta_global
  FROM valid_wons v;
$$;
