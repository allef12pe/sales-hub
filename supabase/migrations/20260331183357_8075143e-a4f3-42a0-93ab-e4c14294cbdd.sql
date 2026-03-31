
CREATE OR REPLACE FUNCTION public.get_atendimento_reunioes_by_sdr(
  start_date text,
  end_date text,
  p_sdr_nutshell_ids integer[] DEFAULT NULL
)
RETURNS TABLE(
  date date,
  sdr_id integer,
  sdr_nome text,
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
    ra.sdr_id::integer,
    u.nome::text AS sdr_nome,
    count(DISTINCT ra.id)::bigint AS ra_count,
    count(DISTINCT r.id)::bigint AS rr_count,
    count(DISTINCT w.id)::bigint AS won_count
  FROM analytics.reuniao_agendada ra
  JOIN analytics.usuarios_provisorio u ON ra.sdr_id = u.nutshell_id
  LEFT JOIN analytics.reuniao r ON r.lead_id = ra.lead_id
    AND r.data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND r.data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz
  LEFT JOIN analytics.wons w ON w.lead_id::bigint = ra.lead_id
    AND w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
  WHERE ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_sdr_nutshell_ids IS NULL OR ra.sdr_id = ANY(p_sdr_nutshell_ids))
  GROUP BY (ra.agendada_para AT TIME ZONE 'America/Sao_Paulo')::date, ra.sdr_id, u.nome
  ORDER BY date, u.nome;
$$;

CREATE OR REPLACE FUNCTION public.get_atendimento_contato_by_sdr(
  start_date text,
  end_date text,
  p_sdr_nutshell_ids integer[] DEFAULT NULL
)
RETURNS TABLE(
  date date,
  sdr_id integer,
  sdr_nome text,
  leads_total bigint,
  contato bigint,
  sem_contato bigint,
  avg_tempo_horas numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    (lf.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS date,
    lf.sdr_id::integer,
    u.nome::text AS sdr_nome,
    count(*)::bigint AS leads_total,
    count(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM analytics.bant b WHERE b.lead_id = lf.nutshell_lead_id
    ))::bigint AS contato,
    count(*) FILTER (WHERE NOT EXISTS (
      SELECT 1 FROM analytics.bant b WHERE b.lead_id = lf.nutshell_lead_id
    ))::bigint AS sem_contato,
    COALESCE(
      round(avg(
        CASE WHEN EXISTS (
          SELECT 1 FROM analytics.bant b WHERE b.lead_id = lf.nutshell_lead_id
        ) THEN
          EXTRACT(EPOCH FROM (
            (SELECT min(b2.logado_em) FROM analytics.bant b2 WHERE b2.lead_id = lf.nutshell_lead_id)
            - lf.created_at
          )) / 3600.0
        END
      )::numeric, 1),
    0) AS avg_tempo_horas
  FROM analytics.leads_formulario lf
  JOIN analytics.usuarios_provisorio u ON lf.sdr_id = u.nutshell_id
  WHERE lf.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
    AND lf.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_sdr_nutshell_ids IS NULL OR lf.sdr_id = ANY(p_sdr_nutshell_ids))
  GROUP BY (lf.created_at AT TIME ZONE 'America/Sao_Paulo')::date, lf.sdr_id, u.nome
  ORDER BY date, u.nome;
$$;
