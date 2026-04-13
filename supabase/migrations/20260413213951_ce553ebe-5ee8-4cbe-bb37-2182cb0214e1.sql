
-- Drop existing functions to recreate
DROP FUNCTION IF EXISTS public.get_reunioes_list(bigint, bigint, integer, integer, text, jsonb, bigint);
DROP FUNCTION IF EXISTS public.get_reunioes_kanban(bigint, bigint, boolean, integer, integer, text, jsonb, bigint);

-- Recreate get_reunioes_list using leads_formulario instead of lead_flat
CREATE OR REPLACE FUNCTION public.get_reunioes_list(
  p_usuario_id bigint,
  p_status_id bigint DEFAULT NULL,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0,
  p_search text DEFAULT NULL,
  p_filters jsonb DEFAULT NULL,
  p_segmento_id bigint DEFAULT NULL
)
RETURNS TABLE(
  id bigint, lead_id bigint, closer_id bigint, sdr_id bigint, creator_id bigint,
  data_inicial_agendada timestamptz, data_final_agendada timestamptz, data_realizada timestamptz,
  status_id bigint, status_label text, tipo_id bigint, tipo_nome text,
  resultado text, observacoes text, link_reuniao text, link_gravacao text, link_transcricao text,
  lead_number bigint, duracao numeric, bant jsonb, bant_status text,
  created_at timestamptz, updated_at timestamptz,
  lead_nome text, lead_email text, lead_telefone text, lead_empresa text, lead_faturamento text,
  closer_nome text, sdr_nome text, creator_nome text,
  total_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid bigint;
  v_extra_where text := '';
  v_sql text;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('reuniao.ver', v_uid);

  IF p_filters IS NOT NULL OR p_segmento_id IS NOT NULL THEN
    v_extra_where := public.build_dynamic_where('reuniao', p_filters, p_segmento_id);
  END IF;
  IF p_status_id IS NOT NULL THEN
    v_extra_where := v_extra_where || ' AND r.status_id = ' || p_status_id;
  END IF;
  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_extra_where := v_extra_where
      || ' AND (lf.nome ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR lf.empresa ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR lf.email ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR r.lead_number::text = ''' || replace(p_search,'''','''''') || '''' || ')';
  END IF;

  v_sql := 'SELECT r.id, r.lead_id, r.closer_id, r.sdr_id, r.creator_id,
    r.data_inicial_agendada, r.data_final_agendada, r.data_realizada,
    r.status_id, COALESCE(rs.label,''—'') AS status_label,
    r.tipo_id, COALESCE(rt.nome,''—'') AS tipo_nome,
    r.resultado, r.observacoes, r.link_reuniao, r.link_gravacao, r.link_transcricao,
    r.lead_number, r.duracao, r.bant, r.bant_status, r.created_at, r.updated_at,
    lf.nome AS lead_nome, lf.email AS lead_email, lf.telefone AS lead_telefone,
    lf.empresa AS lead_empresa, lf.faturamento AS lead_faturamento,
    uc.nome AS closer_nome, us.nome AS sdr_nome, ucr.nome AS creator_nome,
    COUNT(*) OVER() AS total_count
    FROM analytics.reuniao_novo r
    LEFT JOIN analytics.leads_formulario lf ON lf.id = r.lead_id
    LEFT JOIN analytics.reuniao_status rs ON rs.id = r.status_id
    LEFT JOIN analytics.reuniao_tipo rt ON rt.id = r.tipo_id
    LEFT JOIN analytics.usuarios uc ON uc.id = r.closer_id
    LEFT JOIN analytics.usuarios us ON us.id = r.sdr_id
    LEFT JOIN analytics.usuarios ucr ON ucr.id = r.creator_id
    WHERE r.deletado IS NOT TRUE ' || v_extra_where || '
    ORDER BY r.data_inicial_agendada DESC
    LIMIT ' || p_limit || ' OFFSET ' || p_offset;

  RETURN QUERY EXECUTE v_sql;
END;
$$;

-- Recreate get_reunioes_kanban using leads_formulario instead of lead_flat
CREATE OR REPLACE FUNCTION public.get_reunioes_kanban(
  p_usuario_id bigint,
  p_status_id bigint DEFAULT NULL,
  p_is_null_status boolean DEFAULT false,
  p_limit integer DEFAULT 10,
  p_offset integer DEFAULT 0,
  p_search text DEFAULT NULL,
  p_filters jsonb DEFAULT NULL,
  p_segmento_id bigint DEFAULT NULL
)
RETURNS TABLE(
  id bigint, lead_id bigint, lead_number bigint,
  lead_nome text, lead_empresa text,
  closer_id bigint, closer_nome text,
  sdr_id bigint, sdr_nome text,
  data_inicial_agendada timestamptz, data_realizada timestamptz,
  status_id bigint, status_label text,
  tipo_id bigint, tipo_nome text,
  duracao numeric,
  total_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid bigint;
  v_extra_where text := '';
  v_sql text;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('reuniao.ver', v_uid);

  IF p_filters IS NOT NULL OR p_segmento_id IS NOT NULL THEN
    v_extra_where := public.build_dynamic_where('reuniao', p_filters, p_segmento_id);
  END IF;
  IF p_is_null_status THEN
    v_extra_where := v_extra_where || ' AND r.status_id IS NULL';
  ELSIF p_status_id IS NOT NULL THEN
    v_extra_where := v_extra_where || ' AND r.status_id = ' || p_status_id;
  END IF;
  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_extra_where := v_extra_where
      || ' AND (lf.nome ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR lf.empresa ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR r.lead_number::text = ''' || replace(p_search,'''','''''') || ''')';
  END IF;

  v_sql := 'SELECT r.id, r.lead_id, r.lead_number,
    lf.nome AS lead_nome, lf.empresa AS lead_empresa,
    r.closer_id, uc.nome AS closer_nome,
    r.sdr_id, us.nome AS sdr_nome,
    r.data_inicial_agendada, r.data_realizada,
    r.status_id, COALESCE(rs.label,''—'') AS status_label,
    r.tipo_id, COALESCE(rt.nome,''—'') AS tipo_nome,
    r.duracao,
    COUNT(*) OVER() AS total_count
    FROM analytics.reuniao_novo r
    LEFT JOIN analytics.leads_formulario lf ON lf.id = r.lead_id
    LEFT JOIN analytics.reuniao_status rs ON rs.id = r.status_id
    LEFT JOIN analytics.reuniao_tipo rt ON rt.id = r.tipo_id
    LEFT JOIN analytics.usuarios uc ON uc.id = r.closer_id
    LEFT JOIN analytics.usuarios us ON us.id = r.sdr_id
    WHERE r.deletado IS NOT TRUE ' || v_extra_where || '
    ORDER BY r.data_inicial_agendada DESC
    LIMIT ' || p_limit || ' OFFSET ' || p_offset;

  RETURN QUERY EXECUTE v_sql;
END;
$$;
