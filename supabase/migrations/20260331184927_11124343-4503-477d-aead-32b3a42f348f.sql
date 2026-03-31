-- Drop old versions first
DROP FUNCTION IF EXISTS public.get_atendimento_contato_by_sdr(text, text, integer[]);
DROP FUNCTION IF EXISTS public.get_atendimento_reunioes_by_sdr(text, text, integer[]);

-- Optimized contato function using CTEs instead of correlated subqueries
CREATE OR REPLACE FUNCTION public.get_atendimento_contato_by_sdr(
  start_date text,
  end_date text,
  p_sdr_nutshell_ids integer[] DEFAULT NULL
)
RETURNS TABLE(
  date date,
  leads_total bigint,
  contato bigint,
  sem_contato bigint,
  avg_tempo_horas numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH leads_filtrados AS (
    SELECT
      (lf.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dt,
      lf.nutshell_lead_id,
      lf.created_at
    FROM analytics.leads_formulario lf
    WHERE lf.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
      AND lf.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
      AND (p_sdr_nutshell_ids IS NULL OR lf.sdr_id = ANY(p_sdr_nutshell_ids))
  ),
  first_bant AS (
    SELECT b.lead_id, MIN(b.logado_em) AS first_logado_em
    FROM analytics.bant b
    GROUP BY b.lead_id
  )
  SELECT
    lf.dt AS date,
    count(*)::bigint AS leads_total,
    count(fb.lead_id)::bigint AS contato,
    (count(*) - count(fb.lead_id))::bigint AS sem_contato,
    COALESCE(
      round(avg(
        CASE WHEN fb.lead_id IS NOT NULL THEN
          EXTRACT(EPOCH FROM (fb.first_logado_em - lf.created_at)) / 3600.0
        END
      )::numeric, 1),
    0) AS avg_tempo_horas
  FROM leads_filtrados lf
  LEFT JOIN first_bant fb ON fb.lead_id = lf.nutshell_lead_id
  GROUP BY lf.dt
  ORDER BY lf.dt;
$$;

-- Optimized reunioes function - aggregate by date only
CREATE OR REPLACE FUNCTION public.get_atendimento_reunioes_by_sdr(
  start_date text,
  end_date text,
  p_sdr_nutshell_ids integer[] DEFAULT NULL
)
RETURNS TABLE(
  date date,
  ra_count bigint,
  rr_count bigint,
  won_count bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    (ra.agendada_para AT TIME ZONE 'America/Sao_Paulo')::date AS date,
    count(DISTINCT ra.id)::bigint AS ra_count,
    count(DISTINCT r.id)::bigint AS rr_count,
    count(DISTINCT w.id)::bigint AS won_count
  FROM analytics.reuniao_agendada ra
  LEFT JOIN analytics.reuniao r ON r.lead_id = ra.lead_id
    AND r.data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND r.data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz
  LEFT JOIN analytics.wons w ON w.lead_id::bigint = ra.lead_id
    AND w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
  WHERE ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_sdr_nutshell_ids IS NULL OR ra.sdr_id = ANY(p_sdr_nutshell_ids))
  GROUP BY (ra.agendada_para AT TIME ZONE 'America/Sao_Paulo')::date
  ORDER BY date;
$$;

-- Supporting indexes for performance
CREATE INDEX IF NOT EXISTS idx_bant_lead_id_logado_em ON analytics.bant (lead_id, logado_em);
CREATE INDEX IF NOT EXISTS idx_leads_formulario_created_sdr ON analytics.leads_formulario (created_at, sdr_id);