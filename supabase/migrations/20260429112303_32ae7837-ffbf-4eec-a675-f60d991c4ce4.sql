-- Drop previous signature if exists
DROP FUNCTION IF EXISTS analytics.get_sdr_weekly_metrics(bigint[], date, date);

CREATE OR REPLACE FUNCTION analytics.get_sdr_weekly_metrics(
  p_sdr_ids bigint[],
  p_date_min date,
  p_date_max date
)
RETURNS TABLE (
  sdr_id bigint,
  ra bigint,
  rr bigint,
  won bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, analytics
AS $$
BEGIN
  -- Authentication check (reuses project pattern)
  PERFORM analytics.auth_check_autenticacao();

  RETURN QUERY
  WITH base AS (
    SELECT unnest(p_sdr_ids) AS sdr_id
  ),
  ra_counts AS (
    SELECT r.sdr_id, COUNT(*)::bigint AS qtd
    FROM analytics.reuniao_novo r
    WHERE r.deletado IS NOT TRUE
      AND r.sdr_id = ANY(p_sdr_ids)
      AND (r.data_inicial_agendada AT TIME ZONE 'America/Sao_Paulo')::date
            BETWEEN p_date_min AND p_date_max
    GROUP BY r.sdr_id
  ),
  rr_counts AS (
    SELECT r.sdr_id, COUNT(*)::bigint AS qtd
    FROM analytics.reuniao_novo r
    WHERE r.deletado IS NOT TRUE
      AND r.sdr_id = ANY(p_sdr_ids)
      AND r.status_id = 2
      AND r.data_realizada IS NOT NULL
      AND (r.data_realizada AT TIME ZONE 'America/Sao_Paulo')::date
            BETWEEN p_date_min AND p_date_max
    GROUP BY r.sdr_id
  ),
  won_counts AS (
    SELECT w.sdr_id, COUNT(*)::bigint AS qtd
    FROM analytics.wons_novo w
    WHERE w.deletado IS NOT TRUE
      AND w.sdr_id = ANY(p_sdr_ids)
      AND w.data_won IS NOT NULL
      AND (w.data_won AT TIME ZONE 'America/Sao_Paulo')::date
            BETWEEN p_date_min AND p_date_max
    GROUP BY w.sdr_id
  )
  SELECT
    b.sdr_id,
    COALESCE(ra.qtd, 0) AS ra,
    COALESCE(rr.qtd, 0) AS rr,
    COALESCE(w.qtd, 0)  AS won
  FROM base b
  LEFT JOIN ra_counts ra ON ra.sdr_id = b.sdr_id
  LEFT JOIN rr_counts rr ON rr.sdr_id = b.sdr_id
  LEFT JOIN won_counts w ON w.sdr_id = b.sdr_id;
END;
$$;

GRANT EXECUTE ON FUNCTION analytics.get_sdr_weekly_metrics(bigint[], date, date) TO authenticated;