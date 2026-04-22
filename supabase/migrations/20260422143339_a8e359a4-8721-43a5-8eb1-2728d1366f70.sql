DROP FUNCTION IF EXISTS public.insert_won_novo(bigint, bigint, bigint, numeric, jsonb);
DROP FUNCTION IF EXISTS public.insert_won_novo(bigint, bigint, bigint, jsonb);
DROP FUNCTION IF EXISTS public.get_won_detail(bigint);
DROP FUNCTION IF EXISTS public.get_wons_list(bigint, bigint, integer, integer, text, jsonb, bigint);
DROP FUNCTION IF EXISTS public.get_wons_kanban(bigint, bigint, boolean, integer, integer, text, jsonb, bigint);

CREATE OR REPLACE FUNCTION public.insert_won_novo(
  p_lead_id bigint,
  p_lead_number bigint,
  p_produto_id bigint,
  p_pagamentos jsonb
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid bigint;
  v_won_id bigint;
  v_pag jsonb;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();

  INSERT INTO analytics.wons_novo (
    lead_id,
    lead_number,
    produto_id,
    closer_id,
    sdr_id,
    creator_id,
    status_id,
    cashback,
    deletado,
    data_won
  )
  VALUES (
    p_lead_id,
    p_lead_number,
    p_produto_id,
    v_uid,
    v_uid,
    v_uid,
    1,
    0,
    false,
    now() AT TIME ZONE 'America/Sao_Paulo'
  )
  RETURNING id INTO v_won_id;

  FOR v_pag IN SELECT * FROM jsonb_array_elements(COALESCE(p_pagamentos, '[]'::jsonb))
  LOOP
    INSERT INTO analytics.wons_pagamento (
      won_id,
      forma_pagamento,
      valor,
      parcelas,
      sinal,
      link_gerado,
      pago
    )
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

CREATE OR REPLACE FUNCTION public.get_won_detail(p_won_id bigint)
RETURNS TABLE(
  id bigint,
  lead_id bigint,
  lead_number bigint,
  lead_nome text,
  lead_empresa text,
  closer_id bigint,
  closer_nome text,
  sdr_id bigint,
  sdr_nome text,
  creator_id bigint,
  creator_nome text,
  data_won timestamp with time zone,
  created_at timestamp with time zone,
  status_id bigint,
  status_nome text,
  status_ordem integer,
  produto_id bigint,
  produto_nome text,
  valor numeric,
  cashback numeric,
  fechou_na_chamada boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
  SELECT
    w.id::bigint,
    w.lead_id::bigint,
    lf."leadNumber"::bigint AS lead_number,
    lf.nome::text AS lead_nome,
    lf.empresa::text AS lead_empresa,
    w.closer_id::bigint,
    uc.nome::text AS closer_nome,
    w.sdr_id::bigint,
    us.nome::text AS sdr_nome,
    w.creator_id::bigint,
    ucr.nome::text AS creator_nome,
    w.data_won,
    w.created_at,
    w.status_id::bigint,
    ws.nome::text AS status_nome,
    ws.ordem::integer AS status_ordem,
    w.produto_id::bigint,
    p.nome::text AS produto_nome,
    COALESCE(wp.valor_total, 0)::numeric AS valor,
    w.cashback,
    w.fechou_na_chamada
  FROM analytics.wons_novo w
  LEFT JOIN analytics.leads_formulario lf ON lf.id = w.lead_id
  LEFT JOIN analytics.usuarios uc ON uc.id = w.closer_id
  LEFT JOIN analytics.usuarios us ON us.id = w.sdr_id
  LEFT JOIN analytics.usuarios ucr ON ucr.id = w.creator_id
  LEFT JOIN analytics.wons_status ws ON ws.id = w.status_id
  LEFT JOIN analytics.produto p ON p.id = w.produto_id
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(pag.valor), 0) AS valor_total
    FROM analytics.wons_pagamento pag
    WHERE pag.won_id = w.id
      AND pag.deletado IS NOT TRUE
  ) wp ON TRUE
  WHERE w.id = p_won_id
    AND w.deletado IS NOT TRUE;
END;
$function$;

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
  id bigint,
  lead_id bigint,
  lead_number bigint,
  lead_nome text,
  lead_empresa text,
  closer_id bigint,
  closer_nome text,
  sdr_id bigint,
  sdr_nome text,
  creator_id bigint,
  creator_nome text,
  data_won timestamp with time zone,
  status_id bigint,
  status_nome text,
  produto_id bigint,
  produto_nome text,
  valor numeric,
  cashback numeric,
  created_at timestamp with time zone,
  total_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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
    COALESCE(wp.valor_total, 0)::numeric AS valor, w.cashback,
    w.created_at,
    COUNT(*) OVER() AS total_count
    FROM analytics.wons_novo w
    LEFT JOIN analytics.leads_formulario lf ON lf.id = w.lead_id
    LEFT JOIN analytics.wons_status ws ON ws.id = w.status_id
    LEFT JOIN analytics.produto p ON p.id = w.produto_id
    LEFT JOIN analytics.usuarios uc ON uc.id = w.closer_id
    LEFT JOIN analytics.usuarios us ON us.id = w.sdr_id
    LEFT JOIN analytics.usuarios ucr ON ucr.id = w.creator_id
    LEFT JOIN LATERAL (
      SELECT COALESCE(SUM(pag.valor), 0) AS valor_total
      FROM analytics.wons_pagamento pag
      WHERE pag.won_id = w.id
        AND pag.deletado IS NOT TRUE
    ) wp ON TRUE
    WHERE w.deletado IS NOT TRUE ' || v_extra_where || '
    ORDER BY w.data_won DESC NULLS LAST
    LIMIT ' || p_limit || ' OFFSET ' || p_offset;

  RETURN QUERY EXECUTE v_sql;
END;
$function$;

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
  id bigint,
  lead_id bigint,
  lead_number bigint,
  lead_nome text,
  lead_empresa text,
  closer_id bigint,
  closer_nome text,
  sdr_id bigint,
  sdr_nome text,
  data_won timestamp with time zone,
  status_id bigint,
  status_nome text,
  produto_nome text,
  valor numeric,
  total_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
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
    COALESCE(wp.valor_total, 0)::numeric AS valor,
    COUNT(*) OVER() AS total_count
    FROM analytics.wons_novo w
    LEFT JOIN analytics.leads_formulario lf ON lf.id = w.lead_id
    LEFT JOIN analytics.wons_status ws ON ws.id = w.status_id
    LEFT JOIN analytics.produto p ON p.id = w.produto_id
    LEFT JOIN analytics.usuarios uc ON uc.id = w.closer_id
    LEFT JOIN analytics.usuarios us ON us.id = w.sdr_id
    LEFT JOIN LATERAL (
      SELECT COALESCE(SUM(pag.valor), 0) AS valor_total
      FROM analytics.wons_pagamento pag
      WHERE pag.won_id = w.id
        AND pag.deletado IS NOT TRUE
    ) wp ON TRUE
    WHERE w.deletado IS NOT TRUE ' || v_extra_where || '
    ORDER BY w.data_won DESC NULLS LAST
    LIMIT ' || p_limit || ' OFFSET ' || p_offset;

  RETURN QUERY EXECUTE v_sql;
END;
$function$;

DELETE FROM analytics.status_formulario_campo
WHERE entidade_tipo = 'won'
  AND entidade_atributo_id IN (
    SELECT id
    FROM analytics.entidade_atributo
    WHERE entidade_tipo = 'won'
      AND code = 'valor'
  );

UPDATE analytics.entidade_atributo
SET
  sql_expression = '(select coalesce(sum(wp.valor), 0) from analytics.wons_pagamento wp where wp.won_id = w.id and wp.deletado is not true)',
  editavel = false,
  visivel = false,
  permissao_editar = null,
  render_config = COALESCE(render_config, '{}'::jsonb) || jsonb_build_object('display_mode', 'form')
WHERE entidade_tipo = 'won'
  AND code = 'valor';