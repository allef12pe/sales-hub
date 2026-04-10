
-- 1. Drop ALL old overloads of both functions
DROP FUNCTION IF EXISTS public.get_leads_paginated(bigint, integer, integer, text, text, text, bigint[], bigint[], bigint, text, text, jsonb);
DROP FUNCTION IF EXISTS public.get_leads_paginated(bigint, bigint, integer, integer, text, text, text, bigint[], bigint[], text, text, jsonb);
DROP FUNCTION IF EXISTS public.get_leads_kanban(bigint, integer, boolean, integer, integer, text, text, text, bigint);
DROP FUNCTION IF EXISTS public.get_leads_kanban(bigint, bigint, boolean, integer, integer, text, text, text, bigint[], bigint[], jsonb);

-- 2. Helper: build a single filter condition from metadata
CREATE OR REPLACE FUNCTION public.build_filter_condition(
  p_sql_expr text,
  p_dado_tipo text,
  p_operador text,
  p_valor text
) RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_op text;
  v_cond text;
BEGIN
  -- Whitelist operators
  v_op := CASE p_operador
    WHEN '='  THEN '='
    WHEN '!=' THEN '!='
    WHEN '>'  THEN '>'
    WHEN '<'  THEN '<'
    WHEN '>=' THEN '>='
    WHEN '<=' THEN '<='
    WHEN 'ilike' THEN 'ILIKE'
    WHEN 'like'  THEN 'ILIKE'
    WHEN 'is null' THEN 'IS NULL'
    WHEN 'is not null' THEN 'IS NOT NULL'
    ELSE NULL
  END;

  IF v_op IS NULL THEN RETURN ''; END IF;

  -- Nullability operators (no value needed)
  IF v_op IN ('IS NULL', 'IS NOT NULL') THEN
    RETURN ' AND ' || p_sql_expr || ' ' || v_op;
  END IF;

  -- ILIKE: wrap with %
  IF v_op = 'ILIKE' THEN
    RETURN ' AND ' || p_sql_expr || ' ILIKE ' || quote_literal('%' || p_valor || '%');
  END IF;

  -- Type-aware casting
  IF p_dado_tipo IN ('numeric', 'integer', 'bigint') THEN
    RETURN ' AND ' || p_sql_expr || ' ' || v_op || ' ' || quote_literal(p_valor) || '::numeric';
  ELSIF p_dado_tipo IN ('timestamptz', 'timestamp', 'date') THEN
    RETURN ' AND ' || p_sql_expr || ' ' || v_op || ' ' || quote_literal(p_valor) || '::timestamptz';
  ELSIF p_dado_tipo = 'boolean' THEN
    RETURN ' AND ' || p_sql_expr || ' ' || v_op || ' ' || quote_literal(p_valor) || '::boolean';
  ELSE
    -- text, enum: compare lowercase for text equality
    IF v_op IN ('=', '!=') AND p_dado_tipo = 'text' THEN
      RETURN ' AND lower(' || p_sql_expr || ') ' || v_op || ' ' || quote_literal(lower(p_valor));
    ELSE
      RETURN ' AND ' || p_sql_expr || ' ' || v_op || ' ' || quote_literal(p_valor);
    END IF;
  END IF;
END;
$$;

-- 3. Helper: build WHERE from p_filters jsonb array + optional segmento
CREATE OR REPLACE FUNCTION public.build_dynamic_where(
  p_filters jsonb DEFAULT NULL,
  p_segmento_id bigint DEFAULT NULL,
  p_entidade_tipo text DEFAULT 'lead'
) RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_extra_where text := '';
  v_filter_rec jsonb;
  v_sql_expr text;
  v_dado_tipo text;
  v_code text;
  v_op text;
  v_val text;
BEGIN
  -- Apply p_filters
  IF p_filters IS NOT NULL AND jsonb_array_length(p_filters) > 0 THEN
    FOR v_filter_rec IN SELECT * FROM jsonb_array_elements(p_filters) LOOP
      v_code := v_filter_rec->>'code';
      v_op   := v_filter_rec->>'operador';
      v_val  := v_filter_rec->>'valor';

      SELECT ea.sql_expression, ea.dado_tipo INTO v_sql_expr, v_dado_tipo
      FROM analytics.entidade_atributo ea
      WHERE ea.code = v_code AND ea.entidade_tipo = p_entidade_tipo;

      IF NOT FOUND OR v_sql_expr IS NULL THEN CONTINUE; END IF;

      v_extra_where := v_extra_where || build_filter_condition(v_sql_expr, v_dado_tipo, v_op, v_val);
    END LOOP;
  END IF;

  -- Apply segmento conditions
  IF p_segmento_id IS NOT NULL THEN
    FOR v_filter_rec IN
      SELECT jsonb_build_object(
        'sql_expression', ea.sql_expression,
        'dado_tipo', ea.dado_tipo,
        'operador', sc.operador,
        'valor', sc.valor_json->>'valor'
      )
      FROM analytics.segmentos_condicoes sc
      JOIN analytics.entidade_atributo ea ON ea.id = sc.entidade_atributo_id
      WHERE sc.grupo_id IN (
        SELECT sg.id FROM analytics.segmentos_grupos sg WHERE sg.segmento_id = p_segmento_id
      )
      AND sc.ativo = true
    LOOP
      v_sql_expr := v_filter_rec->>'sql_expression';
      v_dado_tipo := v_filter_rec->>'dado_tipo';
      v_op := v_filter_rec->>'operador';
      v_val := v_filter_rec->>'valor';

      IF v_sql_expr IS NOT NULL THEN
        v_extra_where := v_extra_where || build_filter_condition(v_sql_expr, v_dado_tipo, v_op, v_val);
      END IF;
    END LOOP;
  END IF;

  RETURN v_extra_where;
END;
$$;

-- 4. Recreate get_leads_paginated with generic filters
CREATE OR REPLACE FUNCTION public.get_leads_paginated(
  p_usuario_id bigint,
  p_limit integer DEFAULT 25,
  p_offset integer DEFAULT 0,
  p_search text DEFAULT NULL,
  p_sort_field text DEFAULT 'created_at',
  p_sort_dir text DEFAULT 'desc',
  p_filters jsonb DEFAULT NULL,
  p_segmento_id bigint DEFAULT NULL
)
RETURNS TABLE(
  id bigint, created_at timestamptz, nome text, email text, telefone text,
  empresa text, faturamento text, source text, source_name text, campaign text,
  lead_number bigint, nutshell_lead_id bigint, status_id bigint, status_name text,
  sdr_id bigint, sdr_name text, closer_id bigint, possui100k boolean,
  step_submitted integer, total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id      bigint;
  v_nutshell_id  bigint;
  v_is_privileged boolean;
  v_search_lower text;
  v_search_num   bigint;
  v_extra_where  text;
BEGIN
  SELECT u.role_id, u.nutshell_id INTO v_role_id, v_nutshell_id
  FROM analytics.usuarios u WHERE u.id = p_usuario_id;

  v_is_privileged := v_role_id IN (3, 4, 5);

  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_search_lower := lower(trim(p_search));
    BEGIN v_search_num := v_search_lower::bigint; EXCEPTION WHEN OTHERS THEN v_search_num := NULL; END;
  END IF;

  -- Build dynamic WHERE from metadata
  v_extra_where := build_dynamic_where(p_filters, p_segmento_id, 'lead');

  IF v_extra_where <> '' THEN
    RETURN QUERY EXECUTE format(
      'SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
        lf.faturamento::text, lf.source_tag::text, src.nome::text, lf.campaign::text, lf."leadNumber",
        lf.nutshell_lead_id, lf.status_id, ls.status::text,
        lf.sdr_id, u_sdr.nome::text, lf.closer_id, lf.possui100k,
        lf.step_submitted::int,
        count(*) OVER()::bigint
      FROM analytics.leads_formulario lf
      LEFT JOIN analytics.lead_status ls ON ls.id = lf.status_id
      LEFT JOIN analytics.sources src ON src.tag = lf.source_tag
      LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
      WHERE ($1 OR lf.sdr_id = $2 OR lf.assignee_id = $2)
        AND ($3 IS NULL OR lower(lf.nome) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.email) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.telefone) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.empresa) LIKE ''%%'' || $3 || ''%%'' OR ($4 IS NOT NULL AND lf."leadNumber" = $4))
        %s
      ORDER BY
        CASE WHEN $5 = ''created_at'' AND $6 = ''desc'' THEN lf.created_at END DESC NULLS LAST,
        CASE WHEN $5 = ''created_at'' AND $6 = ''asc''  THEN lf.created_at END ASC NULLS LAST,
        CASE WHEN $5 = ''nome'' AND $6 = ''asc''  THEN lf.nome END ASC NULLS LAST,
        CASE WHEN $5 = ''nome'' AND $6 = ''desc'' THEN lf.nome END DESC NULLS LAST,
        CASE WHEN $5 = ''lead_number'' AND $6 = ''desc'' THEN lf."leadNumber" END DESC NULLS LAST,
        CASE WHEN $5 = ''lead_number'' AND $6 = ''asc''  THEN lf."leadNumber" END ASC NULLS LAST,
        lf.id DESC
      LIMIT $7 OFFSET $8', v_extra_where
    ) USING v_is_privileged, v_nutshell_id, v_search_lower, v_search_num,
            p_sort_field, p_sort_dir, p_limit, p_offset;
  ELSE
    RETURN QUERY
    SELECT
      lf.id, lf.created_at,
      lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
      lf.faturamento::text, lf.source_tag::text AS source, src.nome::text AS source_name,
      lf.campaign::text, lf."leadNumber" AS lead_number, lf.nutshell_lead_id,
      lf.status_id, ls.status::text AS status_name,
      lf.sdr_id, u_sdr.nome::text AS sdr_name,
      lf.closer_id, lf.possui100k,
      lf.step_submitted::int,
      count(*) OVER()::bigint AS total_count
    FROM analytics.leads_formulario lf
    LEFT JOIN analytics.lead_status ls ON ls.id = lf.status_id
    LEFT JOIN analytics.sources src ON src.tag = lf.source_tag
    LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
    WHERE
      (v_is_privileged OR lf.sdr_id = v_nutshell_id OR lf.assignee_id = v_nutshell_id)
      AND (
        v_search_lower IS NULL
        OR lower(lf.nome) LIKE '%' || v_search_lower || '%'
        OR lower(lf.email) LIKE '%' || v_search_lower || '%'
        OR lower(lf.telefone) LIKE '%' || v_search_lower || '%'
        OR lower(lf.empresa) LIKE '%' || v_search_lower || '%'
        OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)
      )
    ORDER BY
      CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'desc' THEN lf.created_at END DESC NULLS LAST,
      CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'asc'  THEN lf.created_at END ASC NULLS LAST,
      CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'asc'  THEN lf.nome END ASC NULLS LAST,
      CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'desc' THEN lf.nome END DESC NULLS LAST,
      CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'desc' THEN lf."leadNumber" END DESC NULLS LAST,
      CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'asc'  THEN lf."leadNumber" END ASC NULLS LAST,
      lf.id DESC
    LIMIT p_limit OFFSET p_offset;
  END IF;
END;
$$;

-- 5. Recreate get_leads_kanban with generic filters
CREATE OR REPLACE FUNCTION public.get_leads_kanban(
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
  id bigint, created_at timestamptz, nome text, email text, telefone text,
  empresa text, faturamento text, source text, campaign text,
  lead_number bigint, nutshell_lead_id bigint, status_id bigint,
  sdr_id bigint, sdr_name text, possui100k boolean,
  step_submitted integer, total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id      bigint;
  v_nutshell_id  bigint;
  v_is_privileged boolean;
  v_search_lower text;
  v_search_num   bigint;
  v_extra_where  text;
BEGIN
  SELECT u.role_id, u.nutshell_id INTO v_role_id, v_nutshell_id
  FROM analytics.usuarios u WHERE u.id = p_usuario_id;

  v_is_privileged := v_role_id IN (3, 4, 5);

  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_search_lower := lower(trim(p_search));
    BEGIN v_search_num := v_search_lower::bigint; EXCEPTION WHEN OTHERS THEN v_search_num := NULL; END;
  END IF;

  -- Build dynamic WHERE from metadata
  v_extra_where := build_dynamic_where(p_filters, p_segmento_id, 'lead');

  IF v_extra_where <> '' THEN
    RETURN QUERY EXECUTE format(
      'SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
        lf.faturamento::text, lf.source_tag::text, lf.campaign::text, lf."leadNumber",
        lf.nutshell_lead_id, lf.status_id,
        lf.sdr_id, u_sdr.nome::text, lf.possui100k, lf.step_submitted::int,
        count(*) OVER()::bigint
      FROM analytics.leads_formulario lf
      LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
      WHERE ($1 OR lf.sdr_id = $2 OR lf.assignee_id = $2)
        AND (
          ($3 AND lf.status_id IS NULL)
          OR (NOT $3 AND ($4 IS NULL OR lf.status_id = $4))
        )
        AND ($5 IS NULL OR lower(lf.nome) LIKE ''%%'' || $5 || ''%%'' OR lower(lf.email) LIKE ''%%'' || $5 || ''%%'' OR lower(lf.telefone) LIKE ''%%'' || $5 || ''%%'' OR ($6 IS NOT NULL AND lf."leadNumber" = $6))
        %s
      ORDER BY lf.created_at DESC
      LIMIT $7 OFFSET $8', v_extra_where
    ) USING v_is_privileged, v_nutshell_id,
            p_is_null_status, p_status_id,
            v_search_lower, v_search_num,
            p_limit, p_offset;
  ELSE
    RETURN QUERY
    SELECT
      lf.id, lf.created_at,
      lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
      lf.faturamento::text, lf.source_tag::text AS source, lf.campaign::text,
      lf."leadNumber" AS lead_number, lf.nutshell_lead_id, lf.status_id,
      lf.sdr_id, u_sdr.nome::text AS sdr_name, lf.possui100k,
      lf.step_submitted::int,
      count(*) OVER()::bigint AS total_count
    FROM analytics.leads_formulario lf
    LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
    WHERE
      (v_is_privileged OR lf.sdr_id = v_nutshell_id OR lf.assignee_id = v_nutshell_id)
      AND (
        (p_is_null_status AND lf.status_id IS NULL)
        OR (NOT p_is_null_status AND (p_status_id IS NULL OR lf.status_id = p_status_id))
      )
      AND (
        v_search_lower IS NULL
        OR lower(lf.nome) LIKE '%' || v_search_lower || '%'
        OR lower(lf.email) LIKE '%' || v_search_lower || '%'
        OR lower(lf.telefone) LIKE '%' || v_search_lower || '%'
        OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)
      )
    ORDER BY lf.created_at DESC
    LIMIT p_limit OFFSET p_offset;
  END IF;
END;
$$;
