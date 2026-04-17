
-- =========================================================================
-- 1) Extend entidade_atributo with metadata for UI behavior
-- =========================================================================
ALTER TABLE analytics.entidade_atributo
  ADD COLUMN IF NOT EXISTS ui_control text,
  ADD COLUMN IF NOT EXISTS lookup_config jsonb,
  ADD COLUMN IF NOT EXISTS cardinalidade text NOT NULL DEFAULT 'single',
  ADD COLUMN IF NOT EXISTS min_count int NOT NULL DEFAULT 0;

-- Backfill ui_control from dado_tipo
UPDATE analytics.entidade_atributo
SET ui_control = CASE
  WHEN dado_tipo = 'enum' THEN 'select_static'
  WHEN dado_tipo = 'boolean' THEN 'boolean'
  WHEN dado_tipo IN ('numeric','integer','bigint') THEN 'number'
  WHEN dado_tipo = 'date' THEN 'date'
  WHEN dado_tipo IN ('timestamptz','timestamp') THEN 'datetime'
  WHEN dado_tipo = 'textarea' THEN 'textarea'
  ELSE 'text'
END
WHERE ui_control IS NULL;

-- =========================================================================
-- 2) Configure lookup_config for known FK fields
-- =========================================================================
UPDATE analytics.entidade_atributo
SET ui_control = 'select_lookup',
    lookup_config = jsonb_build_object(
      'source','usuarios',
      'value_col','id',
      'label_col','nome',
      'filter', jsonb_build_object('role_id', 2, 'ativo', true),
      'order_by','nome'
    )
WHERE entidade_tipo='won' AND code='closer_id';

UPDATE analytics.entidade_atributo
SET ui_control = 'select_lookup',
    lookup_config = jsonb_build_object(
      'source','usuarios',
      'value_col','id',
      'label_col','nome',
      'filter', jsonb_build_object('role_id', 1, 'ativo', true),
      'order_by','nome'
    )
WHERE entidade_tipo='won' AND code='sdr_id';

UPDATE analytics.entidade_atributo
SET ui_control = 'select_lookup',
    lookup_config = jsonb_build_object(
      'source','produto',
      'value_col','id',
      'label_col','nome',
      'filter', jsonb_build_object('ativo', true),
      'order_by','nome'
    )
WHERE entidade_tipo='won' AND code='produto_id';

-- Multi-row marker for all pagamento attributes
UPDATE analytics.entidade_atributo
SET cardinalidade = 'multi'
WHERE entidade_tipo = 'pagamento';

-- forma_pagamento as static select (since wons_pagamento.forma_pagamento is text)
UPDATE analytics.entidade_atributo
SET ui_control = 'select_static'
WHERE entidade_tipo='pagamento' AND code = 'forma_pagamento';

-- Seed static options for forma_pagamento if attribute exists and no options yet
DO $$
DECLARE v_attr_id bigint;
BEGIN
  SELECT id INTO v_attr_id FROM analytics.entidade_atributo
   WHERE entidade_tipo='pagamento' AND code='forma_pagamento' LIMIT 1;
  IF v_attr_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM analytics.entidade_atributo_opcao WHERE entidade_atributo_id=v_attr_id) THEN
      INSERT INTO analytics.entidade_atributo_opcao (entidade_atributo_id, valor, label, ordem) VALUES
        (v_attr_id, 'pix','Pix',1),
        (v_attr_id, 'boleto','Boleto',2),
        (v_attr_id, 'cartao_credito','Cartão de Crédito',3),
        (v_attr_id, 'transferencia','Transferência',4),
        (v_attr_id, 'dinheiro','Dinheiro',5);
    END IF;
  END IF;
END$$;

-- =========================================================================
-- 3) Helper: alias prefix -> table/where mapping
-- =========================================================================
CREATE OR REPLACE FUNCTION analytics._resolve_alias(p_sql_expression text)
RETURNS TABLE(alias text, db_col text)
LANGUAGE sql IMMUTABLE AS $$
  SELECT
    lower(split_part(p_sql_expression, '.', 1)) AS alias,
    NULLIF(split_part(p_sql_expression, '.', 2), '') AS db_col
$$;

-- =========================================================================
-- 4) get_lookup_options: dynamic source-driven options
-- =========================================================================
CREATE OR REPLACE FUNCTION public.get_lookup_options(p_atributo_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'analytics'
AS $function$
DECLARE
  v_cfg jsonb;
  v_source text;
  v_value_col text;
  v_label_col text;
  v_order_by text;
  v_filter jsonb;
  v_table text;
  v_where text := 'TRUE';
  v_key text;
  v_val jsonb;
  v_sql text;
  v_result jsonb;
BEGIN
  PERFORM public.auth_check_autenticacao();

  SELECT lookup_config INTO v_cfg
  FROM entidade_atributo WHERE id = p_atributo_id;

  IF v_cfg IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  v_source := v_cfg->>'source';
  v_value_col := COALESCE(v_cfg->>'value_col', 'id');
  v_label_col := COALESCE(v_cfg->>'label_col', 'nome');
  v_order_by := COALESCE(v_cfg->>'order_by', v_label_col);
  v_filter := COALESCE(v_cfg->'filter', '{}'::jsonb);

  -- Whitelist of allowed sources
  v_table := CASE v_source
    WHEN 'usuarios' THEN 'analytics.usuarios'
    WHEN 'produto'  THEN 'analytics.produto'
    WHEN 'time'     THEN 'analytics.time'
    ELSE NULL
  END;

  IF v_table IS NULL THEN
    RAISE EXCEPTION 'Source % not whitelisted', v_source;
  END IF;

  -- Always exclude soft-deleted rows when column exists
  v_where := 'COALESCE(deletado, false) = false';

  FOR v_key, v_val IN SELECT * FROM jsonb_each(v_filter) LOOP
    -- key sanity (alphanum + underscore)
    IF v_key !~ '^[a-zA-Z_][a-zA-Z0-9_]*$' THEN
      RAISE EXCEPTION 'Invalid filter key %', v_key;
    END IF;
    IF jsonb_typeof(v_val) = 'string' THEN
      v_where := v_where || format(' AND %I = %L', v_key, v_val#>>'{}');
    ELSIF jsonb_typeof(v_val) = 'number' THEN
      v_where := v_where || format(' AND %I = %s', v_key, v_val#>>'{}');
    ELSIF jsonb_typeof(v_val) = 'boolean' THEN
      v_where := v_where || format(' AND %I = %s', v_key, v_val#>>'{}');
    END IF;
  END LOOP;

  v_sql := format(
    'SELECT COALESCE(jsonb_agg(jsonb_build_object(''valor'', %I::text, ''label'', %I::text) ORDER BY %I), ''[]''::jsonb) FROM %s WHERE %s',
    v_value_col, v_label_col, v_order_by, v_table, v_where
  );

  EXECUTE v_sql INTO v_result;
  RETURN COALESCE(v_result, '[]'::jsonb);
EXCEPTION WHEN undefined_column THEN
  -- retry without deletado filter
  v_where := 'TRUE';
  FOR v_key, v_val IN SELECT * FROM jsonb_each(v_filter) LOOP
    IF v_key !~ '^[a-zA-Z_][a-zA-Z0-9_]*$' THEN CONTINUE; END IF;
    IF jsonb_typeof(v_val) = 'string' THEN
      v_where := v_where || format(' AND %I = %L', v_key, v_val#>>'{}');
    ELSIF jsonb_typeof(v_val) IN ('number','boolean') THEN
      v_where := v_where || format(' AND %I = %s', v_key, v_val#>>'{}');
    END IF;
  END LOOP;
  v_sql := format(
    'SELECT COALESCE(jsonb_agg(jsonb_build_object(''valor'', %I::text, ''label'', %I::text) ORDER BY %I), ''[]''::jsonb) FROM %s WHERE %s',
    v_value_col, v_label_col, v_order_by, v_table, v_where
  );
  EXECUTE v_sql INTO v_result;
  RETURN COALESCE(v_result, '[]'::jsonb);
END;
$function$;

GRANT EXECUTE ON FUNCTION public.get_lookup_options(bigint) TO authenticated, anon;

-- =========================================================================
-- 5) Helper to resolve target table info from alias
-- =========================================================================
CREATE OR REPLACE FUNCTION analytics._target_for_alias(
  p_alias text,
  p_entity_id bigint,
  p_lead_id bigint
) RETURNS TABLE(target_table text, where_clause text, target_id bigint, supports_multi boolean, fk_col text)
LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  CASE p_alias
    WHEN 'w' THEN
      RETURN QUERY SELECT 'analytics.wons_novo'::text, 'id = $1 AND deletado IS NOT TRUE'::text, p_entity_id, false, NULL::text;
    WHEN 'lf' THEN
      RETURN QUERY SELECT 'analytics.leads_formulario'::text, 'id = $1'::text, p_lead_id, false, NULL::text;
    WHEN 'lp' THEN
      RETURN QUERY SELECT 'analytics.lead_perfil'::text, 'lead_id = $1'::text, p_lead_id, false, NULL::text;
    WHEN 'cl' THEN
      RETURN QUERY SELECT 'analytics.cliente'::text, 'won_id = $1'::text, p_entity_id, false, NULL::text;
    WHEN 'pg' THEN
      RETURN QUERY SELECT 'analytics.wons_pagamento'::text, 'won_id = $1 AND deletado IS NOT TRUE'::text, p_entity_id, true, 'won_id'::text;
    WHEN 'r' THEN
      RETURN QUERY SELECT 'analytics.reuniao_novo'::text, 'id = $1 AND deletado IS NOT TRUE'::text, p_entity_id, false, NULL::text;
    WHEN 'ct' THEN
      RETURN QUERY SELECT 'analytics.contrato'::text, 'won_id = $1 AND deletado IS NOT TRUE'::text, p_entity_id, false, NULL::text;
    ELSE
      RETURN;
  END CASE;
END;
$$;

-- =========================================================================
-- 6) Rewrite get_status_formulario (include new metadata)
-- =========================================================================
CREATE OR REPLACE FUNCTION public.get_status_formulario(p_entidade_tipo text, p_status_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'analytics'
AS $function$
DECLARE v_result jsonb;
BEGIN
  PERFORM public.auth_check_autenticacao();
  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'entidade_atributo_id', sfc.entidade_atributo_id,
      'code', ea.code,
      'label', ea.label,
      'dado_tipo', ea.dado_tipo,
      'ui_control', ea.ui_control,
      'lookup_config', ea.lookup_config,
      'cardinalidade', ea.cardinalidade,
      'min_count', ea.min_count,
      'ordem', sfc.ordem,
      'obrigatorio', sfc.obrigatorio,
      'entidade_origem', ea.entidade_tipo,
      'opcoes', coalesce((
        SELECT jsonb_agg(jsonb_build_object('valor', o.valor, 'label', o.label) ORDER BY o.ordem)
        FROM entidade_atributo_opcao o WHERE o.entidade_atributo_id = ea.id
      ), '[]'::jsonb)
    ) ORDER BY sfc.ordem
  ), '[]'::jsonb)
  INTO v_result
  FROM status_formulario_campo sfc
  JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
  WHERE sfc.entidade_tipo = p_entidade_tipo AND sfc.status_id = p_status_id;
  RETURN v_result;
END;
$function$;

-- =========================================================================
-- 7) Rewrite get_etapa_dados: alias routing + multi-row support
-- =========================================================================
CREATE OR REPLACE FUNCTION public.get_etapa_dados(p_entidade_tipo text, p_entity_id bigint, p_status_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'analytics'
AS $function$
DECLARE
  v_result jsonb := '[]'::jsonb;
  v_campo record;
  v_lead_id bigint;
  v_alias text;
  v_db_col text;
  v_target record;
  v_valor text;
  v_rows jsonb;
BEGIN
  PERFORM public.auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    SELECT lead_id INTO v_lead_id FROM wons_novo WHERE id = p_entity_id AND deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT lead_id INTO v_lead_id FROM reuniao_novo WHERE id = p_entity_id AND deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  END IF;

  FOR v_campo IN
    SELECT
      sfc.entidade_atributo_id,
      ea.code, ea.label, ea.dado_tipo, ea.ui_control, ea.lookup_config,
      ea.cardinalidade, ea.min_count,
      ea.entidade_tipo AS entidade_origem,
      ea.sql_expression,
      sfc.ordem, sfc.obrigatorio,
      coalesce((
        SELECT jsonb_agg(jsonb_build_object('valor', o.valor, 'label', o.label) ORDER BY o.ordem)
        FROM entidade_atributo_opcao o WHERE o.entidade_atributo_id = ea.id
      ), '[]'::jsonb) AS opcoes
    FROM status_formulario_campo sfc
    JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
    WHERE sfc.entidade_tipo = p_entidade_tipo AND sfc.status_id = p_status_id
    ORDER BY sfc.ordem
  LOOP
    SELECT alias, db_col INTO v_alias, v_db_col FROM analytics._resolve_alias(v_campo.sql_expression);
    IF v_db_col IS NULL THEN v_db_col := v_campo.code; END IF;

    SELECT * INTO v_target FROM analytics._target_for_alias(v_alias, p_entity_id, v_lead_id);

    v_valor := NULL;
    v_rows := NULL;

    IF v_target.target_table IS NOT NULL AND v_target.target_id IS NOT NULL THEN
      IF v_campo.cardinalidade = 'multi' AND v_target.supports_multi THEN
        BEGIN
          EXECUTE format(
            'SELECT COALESCE(jsonb_agg(jsonb_build_object(''id'', id, ''valor'', %I::text) ORDER BY id), ''[]''::jsonb) FROM %s WHERE %s',
            v_db_col, v_target.target_table, v_target.where_clause
          ) INTO v_rows USING v_target.target_id;
        EXCEPTION WHEN undefined_column THEN
          v_rows := '[]'::jsonb;
        END;
      ELSE
        BEGIN
          EXECUTE format(
            'SELECT %I::text FROM %s WHERE %s LIMIT 1',
            v_db_col, v_target.target_table, v_target.where_clause
          ) INTO v_valor USING v_target.target_id;
        EXCEPTION WHEN undefined_column THEN
          v_valor := NULL;
        END;
      END IF;
    END IF;

    v_result := v_result || jsonb_build_object(
      'entidade_atributo_id', v_campo.entidade_atributo_id,
      'code', v_campo.code,
      'label', v_campo.label,
      'dado_tipo', v_campo.dado_tipo,
      'ui_control', v_campo.ui_control,
      'lookup_config', v_campo.lookup_config,
      'cardinalidade', v_campo.cardinalidade,
      'min_count', v_campo.min_count,
      'ordem', v_campo.ordem,
      'obrigatorio', v_campo.obrigatorio,
      'entidade_origem', v_campo.entidade_origem,
      'opcoes', v_campo.opcoes,
      'valor', v_valor,
      'rows', v_rows
    );
  END LOOP;

  RETURN v_result;
END;
$function$;

-- =========================================================================
-- 8) Rewrite save_etapa_dados: alias routing + multi-row upsert
-- =========================================================================
CREATE OR REPLACE FUNCTION public.save_etapa_dados(p_entidade_tipo text, p_entity_id bigint, p_dados jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'analytics'
AS $function$
DECLARE
  v_key text;
  v_value text;
  v_value_json jsonb;
  v_campo record;
  v_lead_id bigint;
  v_alias text;
  v_db_col text;
  v_target record;
  v_row jsonb;
  v_row_id bigint;
  v_set_pairs text;
  v_inserted_id bigint;
BEGIN
  PERFORM public.auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    SELECT lead_id INTO v_lead_id FROM wons_novo WHERE id = p_entity_id AND deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT lead_id INTO v_lead_id FROM reuniao_novo WHERE id = p_entity_id AND deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  END IF;

  FOR v_key IN SELECT jsonb_object_keys(p_dados) LOOP
    v_value_json := p_dados -> v_key;

    -- Find attribute by code (any entity)
    SELECT ea.entidade_tipo, ea.sql_expression, ea.code, ea.cardinalidade
    INTO v_campo
    FROM entidade_atributo ea
    WHERE ea.code = v_key
    LIMIT 1;
    IF NOT FOUND THEN CONTINUE; END IF;

    SELECT alias, db_col INTO v_alias, v_db_col FROM analytics._resolve_alias(v_campo.sql_expression);
    IF v_db_col IS NULL THEN v_db_col := v_campo.code; END IF;

    SELECT * INTO v_target FROM analytics._target_for_alias(v_alias, p_entity_id, v_lead_id);
    IF v_target.target_table IS NULL OR v_target.target_id IS NULL THEN CONTINUE; END IF;

    -- Multi-row payload: { "<code>": [{ "id"?: n, "valor": "x" }, ...] }
    IF v_campo.cardinalidade = 'multi' AND jsonb_typeof(v_value_json) = 'array' THEN
      FOR v_row IN SELECT * FROM jsonb_array_elements(v_value_json) LOOP
        v_row_id := NULLIF(v_row->>'id','')::bigint;
        v_value := v_row->>'valor';
        IF v_row_id IS NOT NULL THEN
          BEGIN
            EXECUTE format('UPDATE %s SET %I = $1 WHERE id = $2', v_target.target_table, v_db_col)
              USING v_value, v_row_id;
          EXCEPTION WHEN undefined_column THEN NULL; END;
        ELSE
          -- Insert new row in multi table (only fk + this column)
          IF v_target.fk_col IS NOT NULL THEN
            BEGIN
              EXECUTE format('INSERT INTO %s (%I, %I) VALUES ($1, $2) RETURNING id',
                v_target.target_table, v_target.fk_col, v_db_col)
                INTO v_inserted_id USING v_target.target_id, v_value;
            EXCEPTION WHEN undefined_column THEN NULL; END;
          END IF;
        END IF;
      END LOOP;
    ELSE
      -- Single value
      IF jsonb_typeof(v_value_json) IN ('string','number','boolean') THEN
        v_value := v_value_json #>> '{}';
      ELSE
        v_value := p_dados ->> v_key;
      END IF;

      BEGIN
        EXECUTE format('UPDATE %s SET %I = $1 WHERE %s', v_target.target_table, v_db_col, v_target.where_clause)
          USING v_value, v_target.target_id;
      EXCEPTION WHEN undefined_column THEN
        -- fallback to etapa_dados only for main entity
        IF v_campo.entidade_tipo = p_entidade_tipo AND p_entidade_tipo = 'won' THEN
          UPDATE wons_novo
          SET etapa_dados = coalesce(etapa_dados, '{}'::jsonb) || jsonb_build_object(v_key, v_value)
          WHERE id = p_entity_id AND deletado IS NOT TRUE;
        END IF;
      END;
    END IF;
  END LOOP;
END;
$function$;
