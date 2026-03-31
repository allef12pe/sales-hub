
CREATE OR REPLACE FUNCTION public.get_sdr_individual_metrics(
  p_user_id integer,
  start_date text,
  end_date text
)
RETURNS TABLE(
  nutshell_id integer,
  nome text,
  cargo text,
  photo_url text,
  data_admissao date,
  rr_count bigint,
  ra_count bigint,
  noshow_count bigint,
  won_count bigint,
  leads_total bigint,
  bant_total bigint,
  avg_tempo_agendamento numeric,
  avg_tempo_contato numeric,
  avg_tempo_fechamento numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_nutshell_id integer;
BEGIN
  SELECT u.nutshell_id INTO v_nutshell_id
  FROM analytics.usuarios_provisorio u
  WHERE u.id = p_user_id;

  IF v_nutshell_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    v_nutshell_id AS nutshell_id,
    u.nome::text,
    u.cargo::text,
    u.photo_url::text,
    u.data_admissao::date,
    -- RR
    (SELECT count(*) FROM analytics.reuniao r
     WHERE r.sdr_id = v_nutshell_id
       AND r.data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND r.data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint AS rr_count,
    -- RA
    (SELECT count(*) FROM analytics.reuniao_agendada ra
     WHERE ra.sdr_id = v_nutshell_id
       AND ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint AS ra_count,
    -- No-Show
    (SELECT count(*) FROM analytics.noshow ns
     WHERE ns.sdr_id = v_nutshell_id
       AND ns.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND ns.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint AS noshow_count,
    -- Won
    (SELECT count(*) FROM analytics.wons w
     WHERE w.sdr_id = v_nutshell_id
       AND w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint AS won_count,
    -- Leads
    (SELECT count(*) FROM analytics.leads_formulario lf
     WHERE lf.sdr_id = v_nutshell_id
       AND lf.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND lf.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint AS leads_total,
    -- BANT
    (SELECT count(*) FROM analytics.bant b
     WHERE b.sdr_id = v_nutshell_id
       AND b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint AS bant_total,
    -- Tempo médio agendamento (horas): lead → RA
    COALESCE((
      SELECT round(avg(EXTRACT(EPOCH FROM (ra2.agendada_para - lf2.created_at)) / 3600.0)::numeric, 1)
      FROM analytics.leads_formulario lf2
      JOIN analytics.reuniao_agendada ra2 ON lf2.nutshell_lead_id = ra2.lead_id
      WHERE ra2.sdr_id = v_nutshell_id
        AND ra2.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
        AND ra2.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
        AND ra2.agendada_para >= lf2.created_at
    ), 0)::numeric AS avg_tempo_agendamento,
    -- Tempo médio 1o contato (horas): lead → BANT
    COALESCE((
      SELECT round(avg(EXTRACT(EPOCH FROM (b2.logado_em - lf3.created_at)) / 3600.0)::numeric, 1)
      FROM analytics.leads_formulario lf3
      JOIN analytics.bant b2 ON lf3.nutshell_lead_id = b2.lead_id
      WHERE b2.sdr_id = v_nutshell_id
        AND b2.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz
        AND b2.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
        AND b2.logado_em >= lf3.created_at
    ), 0)::numeric AS avg_tempo_contato,
    -- Tempo médio fechamento (horas): lead → Won
    COALESCE((
      SELECT round(avg(EXTRACT(EPOCH FROM (w2.data_won - lf4.created_at)) / 3600.0)::numeric, 1)
      FROM analytics.leads_formulario lf4
      JOIN analytics.wons w2 ON lf4.nutshell_lead_id = w2.lead_id::bigint
      WHERE w2.sdr_id = v_nutshell_id
        AND w2.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
        AND w2.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
        AND w2.data_won >= lf4.created_at
    ), 0)::numeric AS avg_tempo_fechamento
  FROM analytics.usuarios_provisorio u
  WHERE u.id = p_user_id;
END;
$$;
