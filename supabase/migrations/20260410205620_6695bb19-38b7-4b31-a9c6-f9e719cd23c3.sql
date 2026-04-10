
-- 1) Insert reuniao entity attributes
INSERT INTO analytics.entidade_atributo (entidade_tipo, code, label, dado_tipo, sql_expression)
VALUES
  ('reuniao', 'lead_nome',              'Lead',             'text',        'lf.nome'),
  ('reuniao', 'lead_empresa',           'Empresa',          'text',        'lf.empresa'),
  ('reuniao', 'closer_id',             'Closer',           'enum',        'r.closer_id'),
  ('reuniao', 'sdr_id',               'SDR',              'enum',        'r.sdr_id'),
  ('reuniao', 'tipo_id',              'Tipo',             'enum',        'r.tipo_id'),
  ('reuniao', 'data_inicial_agendada', 'Data agendada',    'timestamptz', 'r.data_inicial_agendada'),
  ('reuniao', 'data_realizada',        'Data realizada',   'timestamptz', 'r.data_realizada'),
  ('reuniao', 'duracao',               'Duração (min)',    'numeric',     'r.duracao')
ON CONFLICT DO NOTHING;

-- Operators for text
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('ilike'), ('='), ('!='), ('is null'), ('is not null')) AS op(operador)
WHERE ea.entidade_tipo = 'reuniao' AND ea.dado_tipo = 'text'
ON CONFLICT DO NOTHING;

-- Operators for enum
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='), ('!='), ('is null'), ('is not null')) AS op(operador)
WHERE ea.entidade_tipo = 'reuniao' AND ea.dado_tipo = 'enum'
ON CONFLICT DO NOTHING;

-- Operators for timestamptz
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='), ('!='), ('>'), ('>='), ('<'), ('<='), ('between'), ('is null'), ('is not null')) AS op(operador)
WHERE ea.entidade_tipo = 'reuniao' AND ea.dado_tipo = 'timestamptz'
ON CONFLICT DO NOTHING;

-- Operators for numeric
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='), ('!='), ('>'), ('>='), ('<'), ('<='), ('between'), ('is null'), ('is not null')) AS op(operador)
WHERE ea.entidade_tipo = 'reuniao' AND ea.dado_tipo = 'numeric'
ON CONFLICT DO NOTHING;

-- Enum options for closer_id
INSERT INTO analytics.entidade_atributo_opcao (entidade_atributo_id, valor, label)
SELECT ea.id, u.id::text, u.nome
FROM analytics.entidade_atributo ea
CROSS JOIN analytics.usuarios u
WHERE ea.entidade_tipo = 'reuniao' AND ea.code = 'closer_id' AND u.ativo = true
ON CONFLICT DO NOTHING;

-- Enum options for sdr_id
INSERT INTO analytics.entidade_atributo_opcao (entidade_atributo_id, valor, label)
SELECT ea.id, u.id::text, u.nome
FROM analytics.entidade_atributo ea
CROSS JOIN analytics.usuarios u
WHERE ea.entidade_tipo = 'reuniao' AND ea.code = 'sdr_id' AND u.ativo = true
ON CONFLICT DO NOTHING;

-- Enum options for tipo_id
INSERT INTO analytics.entidade_atributo_opcao (entidade_atributo_id, valor, label)
SELECT ea.id, rt.id::text, rt.nome
FROM analytics.entidade_atributo ea
CROSS JOIN analytics.reuniao_tipo rt
WHERE ea.entidade_tipo = 'reuniao' AND ea.code = 'tipo_id'
ON CONFLICT DO NOTHING;

-- 2) Drop old get_reunioes_list
DROP FUNCTION IF EXISTS public.get_reunioes_list(bigint, text, text, text, bigint);

-- 3) Rewrite get_reunioes_list
CREATE OR REPLACE FUNCTION public.get_reunioes_list(
  p_usuario_id   bigint,
  p_status_id    bigint    DEFAULT NULL,
  p_limit        int       DEFAULT 50,
  p_offset       int       DEFAULT 0,
  p_search       text      DEFAULT NULL,
  p_filters      jsonb     DEFAULT NULL,
  p_segmento_id  bigint    DEFAULT NULL
)
RETURNS TABLE(
  id bigint, lead_id bigint, closer_id bigint, sdr_id bigint, creator_id bigint,
  data_inicial_agendada timestamptz, data_final_agendada timestamptz, data_realizada timestamptz,
  status_id bigint, status_label text, tipo_id bigint, tipo_nome text,
  resultado text, observacoes text, link_reuniao text, link_gravacao text, link_transcricao text,
  lead_number bigint, duracao int, bant jsonb, bant_status text,
  created_at timestamptz, updated_at timestamptz,
  lead_nome text, lead_email text, lead_telefone text, lead_empresa text, lead_faturamento text,
  closer_nome text, sdr_nome text, creator_nome text, total_count bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_extra_where text := '';
  v_sql text;
BEGIN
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
    LEFT JOIN analytics.lead_flat lf ON lf.id = r.lead_id
    LEFT JOIN analytics.reuniao_status rs ON rs.id = r.status_id
    LEFT JOIN analytics.reuniao_tipo rt ON rt.id = r.tipo_id
    LEFT JOIN analytics.usuarios uc ON uc.id = r.closer_id
    LEFT JOIN analytics.usuarios us ON us.id = r.sdr_id
    LEFT JOIN analytics.usuarios ucr ON ucr.id = r.creator_id
    WHERE 1=1 ' || v_extra_where || '
    ORDER BY r.data_inicial_agendada DESC
    LIMIT ' || p_limit || ' OFFSET ' || p_offset;

  RETURN QUERY EXECUTE v_sql;
END;
$$;

-- 4) Create get_reunioes_kanban
CREATE OR REPLACE FUNCTION public.get_reunioes_kanban(
  p_usuario_id bigint, p_status_id bigint DEFAULT NULL,
  p_is_null_status boolean DEFAULT false, p_limit int DEFAULT 10, p_offset int DEFAULT 0,
  p_search text DEFAULT NULL, p_filters jsonb DEFAULT NULL, p_segmento_id bigint DEFAULT NULL
)
RETURNS TABLE(
  id bigint, lead_id bigint, closer_id bigint, sdr_id bigint,
  data_inicial_agendada timestamptz, data_realizada timestamptz,
  status_id bigint, status_label text, tipo_id bigint, tipo_nome text,
  lead_number bigint, duracao int,
  lead_nome text, lead_empresa text, closer_nome text, sdr_nome text, total_count bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_extra_where text := '';
  v_sql text;
BEGIN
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
      || ' OR r.lead_number::text = ''' || replace(p_search,'''','''''') || '''' || ')';
  END IF;

  v_sql := 'SELECT r.id, r.lead_id, r.closer_id, r.sdr_id,
    r.data_inicial_agendada, r.data_realizada,
    r.status_id, COALESCE(rs.label,''—'') AS status_label,
    r.tipo_id, COALESCE(rt.nome,''—'') AS tipo_nome,
    r.lead_number, r.duracao,
    lf.nome AS lead_nome, lf.empresa AS lead_empresa,
    uc.nome AS closer_nome, us.nome AS sdr_nome,
    COUNT(*) OVER() AS total_count
    FROM analytics.reuniao_novo r
    LEFT JOIN analytics.lead_flat lf ON lf.id = r.lead_id
    LEFT JOIN analytics.reuniao_status rs ON rs.id = r.status_id
    LEFT JOIN analytics.reuniao_tipo rt ON rt.id = r.tipo_id
    LEFT JOIN analytics.usuarios uc ON uc.id = r.closer_id
    LEFT JOIN analytics.usuarios us ON us.id = r.sdr_id
    WHERE 1=1 ' || v_extra_where || '
    ORDER BY r.data_inicial_agendada DESC
    LIMIT ' || p_limit || ' OFFSET ' || p_offset;

  RETURN QUERY EXECUTE v_sql;
END;
$$;
