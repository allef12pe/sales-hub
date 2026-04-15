
-- 1) get_wons_statuses
CREATE OR REPLACE FUNCTION public.get_wons_statuses()
RETURNS TABLE(id bigint, label text, ordem smallint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
    SELECT ws.id, ws.nome::text AS label, ws.ordem
    FROM analytics.wons_status ws
    WHERE ws.deletado IS NOT TRUE AND ws.ativo = true
    ORDER BY ws.ordem;
END;
$function$;

-- 2) get_produtos_ativos (drop first to avoid ambiguity)
DROP FUNCTION IF EXISTS public.get_produtos_ativos();
CREATE OR REPLACE FUNCTION public.get_produtos_ativos()
RETURNS TABLE(id bigint, nome text, valor_base numeric)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
    SELECT p.id, p.nome, p.valor_base
    FROM analytics.produto p
    WHERE p.deletado IS NOT TRUE AND p.ativo = true
    ORDER BY p.nome;
END;
$function$;

-- 3) get_wons_list
CREATE OR REPLACE FUNCTION public.get_wons_list(
  p_usuario_id bigint,
  p_status_id bigint DEFAULT NULL,
  p_limit integer DEFAULT 20,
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
  creator_id bigint, creator_nome text,
  data_won timestamp with time zone,
  status_id bigint, status_nome text,
  produto_id bigint, produto_nome text,
  valor numeric, cashback numeric,
  created_at timestamp with time zone,
  total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_uid bigint;
  v_extra_where text := '';
  v_sql text;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();

  IF p_filters IS NOT NULL OR p_segmento_id IS NOT NULL THEN
    v_extra_where := public.build_dynamic_where('won', p_filters, p_segmento_id);
  END IF;
  IF p_status_id IS NOT NULL THEN
    v_extra_where := v_extra_where || ' AND w.status_id = ' || p_status_id;
  END IF;
  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_extra_where := v_extra_where
      || ' AND (lf.nome ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR lf.empresa ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR w.lead_number::text = ''' || replace(p_search,'''','''''') || ''')';
  END IF;

  v_sql := 'SELECT w.id, w.lead_id, w.lead_number,
    lf.nome AS lead_nome, lf.empresa AS lead_empresa,
    w.closer_id, uc.nome AS closer_nome,
    w.sdr_id, us.nome AS sdr_nome,
    w.creator_id, ucr.nome AS creator_nome,
    w.data_won,
    w.status_id, COALESCE(ws.nome,''—'') AS status_nome,
    w.produto_id, COALESCE(p.nome,''—'') AS produto_nome,
    w.valor, w.cashback,
    w.created_at,
    COUNT(*) OVER() AS total_count
    FROM analytics.wons_novo w
    LEFT JOIN analytics.leads_formulario lf ON lf.id = w.lead_id
    LEFT JOIN analytics.wons_status ws ON ws.id = w.status_id
    LEFT JOIN analytics.produto p ON p.id = w.produto_id
    LEFT JOIN analytics.usuarios uc ON uc.id = w.closer_id
    LEFT JOIN analytics.usuarios us ON us.id = w.sdr_id
    LEFT JOIN analytics.usuarios ucr ON ucr.id = w.creator_id
    WHERE w.deletado IS NOT TRUE ' || v_extra_where || '
    ORDER BY w.data_won DESC NULLS LAST
    LIMIT ' || p_limit || ' OFFSET ' || p_offset;

  RETURN QUERY EXECUTE v_sql;
END;
$function$;

-- 4) get_wons_kanban
CREATE OR REPLACE FUNCTION public.get_wons_kanban(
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
  data_won timestamp with time zone,
  status_id bigint, status_nome text,
  produto_nome text, valor numeric,
  total_count bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_uid bigint;
  v_extra_where text := '';
  v_sql text;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();

  IF p_filters IS NOT NULL OR p_segmento_id IS NOT NULL THEN
    v_extra_where := public.build_dynamic_where('won', p_filters, p_segmento_id);
  END IF;
  IF p_is_null_status THEN
    v_extra_where := v_extra_where || ' AND w.status_id IS NULL';
  ELSIF p_status_id IS NOT NULL THEN
    v_extra_where := v_extra_where || ' AND w.status_id = ' || p_status_id;
  END IF;
  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_extra_where := v_extra_where
      || ' AND (lf.nome ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR lf.empresa ILIKE ''%' || replace(p_search,'''','''''') || '%'''
      || ' OR w.lead_number::text = ''' || replace(p_search,'''','''''') || ''')';
  END IF;

  v_sql := 'SELECT w.id, w.lead_id, w.lead_number,
    lf.nome AS lead_nome, lf.empresa AS lead_empresa,
    w.closer_id, uc.nome AS closer_nome,
    w.sdr_id, us.nome AS sdr_nome,
    w.data_won,
    w.status_id, COALESCE(ws.nome,''—'') AS status_nome,
    COALESCE(p.nome,''—'') AS produto_nome,
    w.valor,
    COUNT(*) OVER() AS total_count
    FROM analytics.wons_novo w
    LEFT JOIN analytics.leads_formulario lf ON lf.id = w.lead_id
    LEFT JOIN analytics.wons_status ws ON ws.id = w.status_id
    LEFT JOIN analytics.produto p ON p.id = w.produto_id
    LEFT JOIN analytics.usuarios uc ON uc.id = w.closer_id
    LEFT JOIN analytics.usuarios us ON us.id = w.sdr_id
    WHERE w.deletado IS NOT TRUE ' || v_extra_where || '
    ORDER BY w.data_won DESC NULLS LAST
    LIMIT ' || p_limit || ' OFFSET ' || p_offset;

  RETURN QUERY EXECUTE v_sql;
END;
$function$;

-- 5) insert_won_novo
CREATE OR REPLACE FUNCTION public.insert_won_novo(
  p_lead_id bigint,
  p_lead_number bigint,
  p_produto_id bigint,
  p_valor numeric,
  p_pagamentos jsonb
)
RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_uid bigint;
  v_won_id bigint;
  v_pag jsonb;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();

  INSERT INTO analytics.wons_novo (lead_id, lead_number, produto_id, valor, closer_id, sdr_id, creator_id, status_id, cashback, deletado, data_won)
  VALUES (p_lead_id, p_lead_number, p_produto_id, p_valor, v_uid, v_uid, v_uid, 1, 0, false, now() AT TIME ZONE 'America/Sao_Paulo')
  RETURNING id INTO v_won_id;

  FOR v_pag IN SELECT * FROM jsonb_array_elements(p_pagamentos)
  LOOP
    INSERT INTO analytics.wons_pagamento (won_id, forma_pagamento, valor, parcelas, sinal, link_gerado, pago)
    VALUES (
      v_won_id,
      v_pag->>'forma_pagamento',
      (v_pag->>'valor')::numeric,
      COALESCE((v_pag->>'parcelas')::smallint, 1),
      COALESCE((v_pag->>'sinal')::boolean, false),
      COALESCE(v_pag->>'link_gerado', 'nao solicitado')::analytics.status_processamento,
      false
    );
  END LOOP;

  RETURN v_won_id;
END;
$function$;

-- 6) Configure entidade_tipo for 'won'
INSERT INTO analytics.entidade_tipo (code, nome, descricao, ativo, source_relation, source_pk_sql, source_base_where)
VALUES ('won', 'Vendas', 'Dados das vendas (wons_novo)', true, 'analytics.wons_novo w', 'w.id', 'w.deletado IS NOT TRUE')
ON CONFLICT (code) DO UPDATE SET
  nome = EXCLUDED.nome,
  descricao = EXCLUDED.descricao,
  source_relation = EXCLUDED.source_relation,
  source_pk_sql = EXCLUDED.source_pk_sql,
  source_base_where = EXCLUDED.source_base_where;

-- 7) Configure entidade_atributo for 'won'
INSERT INTO analytics.entidade_atributo (entidade_tipo, code, label, dado_tipo, sql_expression, segmentavel, filtravel, organizavel, ativo)
VALUES
  ('won', 'lead_nome', 'Lead', 'text', 'lf.nome', true, true, true, true),
  ('won', 'lead_empresa', 'Empresa', 'text', 'lf.empresa', true, true, true, true),
  ('won', 'closer_id', 'Closer', 'enum', 'w.closer_id', true, true, true, true),
  ('won', 'sdr_id', 'SDR', 'enum', 'w.sdr_id', true, true, true, true),
  ('won', 'data_won', 'Data da venda', 'timestamptz', 'w.data_won', true, true, true, true),
  ('won', 'valor', 'Valor', 'numeric', 'w.valor', true, true, true, true),
  ('won', 'produto_id', 'Produto', 'enum', 'w.produto_id', true, true, true, true)
ON CONFLICT DO NOTHING;
