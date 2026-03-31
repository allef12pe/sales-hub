CREATE OR REPLACE FUNCTION public.get_leads_faturamento_by_date(
  start_date text,
  end_date text,
  p_campaign text DEFAULT NULL,
  p_source text DEFAULT NULL
)
RETURNS TABLE(
  date date,
  nao_tem bigint,
  menos_30k bigint,
  f_30_50k bigint,
  f_50_100k bigint,
  f_100_250k bigint,
  f_250_500k bigint,
  f_500k_1m bigint,
  f_1_5m bigint,
  f_5_25m bigint,
  f_25_50m bigint,
  f_50m_mais bigint,
  sem_info bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    (created_at AT TIME ZONE 'America/Sao_Paulo')::date AS date,
    count(*) FILTER (WHERE faturamento = 'NAO TEM')::bigint AS nao_tem,
    count(*) FILTER (WHERE faturamento = '- 30 MIL')::bigint AS menos_30k,
    count(*) FILTER (WHERE faturamento = '30 A 50 MIL')::bigint AS f_30_50k,
    count(*) FILTER (WHERE faturamento = '50 A 100MIL')::bigint AS f_50_100k,
    count(*) FILTER (WHERE faturamento = '100 A 250 MIL')::bigint AS f_100_250k,
    count(*) FILTER (WHERE faturamento = '250 A 500 MIL')::bigint AS f_250_500k,
    count(*) FILTER (WHERE faturamento = '500 MIL A 1 MILHAO')::bigint AS f_500k_1m,
    count(*) FILTER (WHERE faturamento = '1 A 5 MILHOES')::bigint AS f_1_5m,
    count(*) FILTER (WHERE faturamento = '5 A 25 MILHOES')::bigint AS f_5_25m,
    count(*) FILTER (WHERE faturamento = '25 A 50 MILHOES')::bigint AS f_25_50m,
    count(*) FILTER (WHERE faturamento = '+50 MILHOES')::bigint AS f_50m_mais,
    count(*) FILTER (WHERE faturamento IS NULL)::bigint AS sem_info
  FROM analytics.leads_formulario
  WHERE created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_campaign IS NULL OR campaign = p_campaign)
    AND (p_source IS NULL OR source = p_source)
  GROUP BY (created_at AT TIME ZONE 'America/Sao_Paulo')::date
  ORDER BY date;
$$;