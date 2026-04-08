
-- 1. Recreate get_usuarios_by_funcao using analytics.usuarios + analytics.roles
CREATE OR REPLACE FUNCTION public.get_usuarios_by_funcao(p_funcao text)
RETURNS TABLE(id integer, nome text, nutshell_id integer, photo_url text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT u.id::integer, u.nome::text, u.nutshell_id::integer, u.foto_url::text AS photo_url
  FROM analytics.usuarios u
  JOIN analytics.roles r ON r.id = u.role_id
  WHERE upper(r.nome) = upper(p_funcao)
    AND u.ativo = true
    AND u.deletado = false
  ORDER BY u.nome;
$$;

-- 2. Recreate get_sdr_individual_metrics using analytics.usuarios + analytics.roles
CREATE OR REPLACE FUNCTION public.get_sdr_individual_metrics(p_user_id integer, start_date text, end_date text)
RETURNS TABLE(nutshell_id integer, nome text, cargo text, photo_url text, data_admissao date, rr_count bigint, ra_count bigint, noshow_count bigint, won_count bigint, leads_total bigint, bant_total bigint, avg_tempo_agendamento numeric, avg_tempo_contato numeric, avg_tempo_fechamento numeric)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_nutshell_id integer;
BEGIN
  SELECT u.nutshell_id::integer INTO v_nutshell_id
  FROM analytics.usuarios u
  WHERE u.id = p_user_id;

  IF v_nutshell_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    v_nutshell_id AS nutshell_id,
    u.nome::text,
    r.nome::text AS cargo,
    u.foto_url::text AS photo_url,
    u.created_at::date AS data_admissao,
    (SELECT count(*) FROM analytics.reuniao re
     WHERE re.sdr_id = v_nutshell_id
       AND re.data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND re.data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint,
    (SELECT count(*) FROM analytics.reuniao_agendada ra
     WHERE ra.sdr_id = v_nutshell_id
       AND ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint,
    (SELECT count(*) FROM analytics.noshow ns
     WHERE ns.sdr_id = v_nutshell_id
       AND ns.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND ns.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint,
    (SELECT count(*) FROM analytics.wons w
     WHERE w.sdr_id = v_nutshell_id
       AND w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint,
    (SELECT count(*) FROM analytics.leads_formulario lf
     WHERE lf.sdr_id = v_nutshell_id
       AND lf.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND lf.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint,
    (SELECT count(*) FROM analytics.bant b
     WHERE b.sdr_id = v_nutshell_id
       AND b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz
       AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
    )::bigint,
    COALESCE((
      SELECT round(avg(EXTRACT(EPOCH FROM (ra2.agendada_para - lf2.created_at)) / 3600.0)::numeric, 1)
      FROM analytics.leads_formulario lf2
      JOIN analytics.reuniao_agendada ra2 ON lf2.nutshell_lead_id = ra2.lead_id
      WHERE ra2.sdr_id = v_nutshell_id
        AND ra2.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz
        AND ra2.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz
        AND ra2.agendada_para >= lf2.created_at
    ), 0)::numeric,
    COALESCE((
      SELECT round(avg(EXTRACT(EPOCH FROM (b2.logado_em - lf3.created_at)) / 3600.0)::numeric, 1)
      FROM analytics.leads_formulario lf3
      JOIN analytics.bant b2 ON lf3.nutshell_lead_id = b2.lead_id
      WHERE b2.sdr_id = v_nutshell_id
        AND b2.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz
        AND b2.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
        AND b2.logado_em >= lf3.created_at
    ), 0)::numeric,
    COALESCE((
      SELECT round(avg(EXTRACT(EPOCH FROM (w2.data_won - lf4.created_at)) / 3600.0)::numeric, 1)
      FROM analytics.leads_formulario lf4
      JOIN analytics.wons w2 ON lf4.nutshell_lead_id = w2.lead_id::bigint
      WHERE w2.sdr_id = v_nutshell_id
        AND w2.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz
        AND w2.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz
        AND w2.data_won >= lf4.created_at
    ), 0)::numeric
  FROM analytics.usuarios u
  LEFT JOIN analytics.roles r ON r.id = u.role_id
  WHERE u.id = p_user_id;
END;
$function$;

-- 3. Create link_auth_user RPC for Google OAuth linking
CREATE OR REPLACE FUNCTION public.link_auth_user(
  p_auth_id uuid,
  p_email text,
  p_nome text,
  p_photo text
)
RETURNS TABLE(id bigint, nome text, email text, funcao text, photo_url text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Try to link auth_id to existing record by email
  UPDATE analytics.usuarios
  SET auth_id = p_auth_id,
      foto_url = COALESCE(analytics.usuarios.foto_url, p_photo)
  WHERE lower(analytics.usuarios.email) = lower(p_email)
    AND analytics.usuarios.auth_id IS NULL;

  -- Return existing record
  RETURN QUERY
  SELECT u.id, u.nome::text, u.email::text, COALESCE(r.nome, '')::text AS funcao, u.foto_url::text AS photo_url
  FROM analytics.usuarios u
  LEFT JOIN analytics.roles r ON r.id = u.role_id
  WHERE lower(u.email) = lower(p_email)
  LIMIT 1;

  IF FOUND THEN RETURN; END IF;

  -- If not found, create new record
  RETURN QUERY
  INSERT INTO analytics.usuarios (nome, email, foto_url, auth_id, ativo, deletado)
  VALUES (p_nome, p_email, p_photo, p_auth_id, true, false)
  RETURNING
    analytics.usuarios.id,
    analytics.usuarios.nome::text,
    analytics.usuarios.email::text,
    ''::text AS funcao,
    analytics.usuarios.foto_url::text AS photo_url;
END;
$function$;
