-- 1) Fix public.save_etapa_dados: replace record-based partial assignments with simple text vars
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
  v_lead_id bigint;
  v_alias text;
  v_db_col text;
  v_target record;
  v_origem text;
  v_records jsonb;
  v_record jsonb;
  v_rec_id bigint;
  v_valores jsonb;
  v_existing_ids bigint[];
  v_kept_ids bigint[];
  v_t_table text;
  v_t_where text;
  v_t_id bigint;
  v_fk_col text;
  v_field_code text;
  v_field_value text;
  v_inserted_id bigint;
  v_cols_sql text;
  v_vals_sql text;
  v_insert_sql text;
  v_where_fixed text;
  v_col_type text;
  v_table_only text;
  v_sql_expr text;       -- replaces v_campo.sql_expression
  v_attr_sql text;       -- replaces v_attr.sql_expression
  v_campo_entidade text; -- replaces v_campo.entidade_tipo
  v_campo_code text;     -- replaces v_campo.code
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

    -- ============== MULTI_GROUP payload ==============
    IF v_key LIKE '\_\_group\_%\_\_' ESCAPE '\' AND jsonb_typeof(v_value_json) = 'array' THEN
      v_origem := substring(v_key from 9 for length(v_key) - 12);

      v_sql_expr := NULL;
      SELECT ea.sql_expression INTO v_sql_expr
      FROM entidade_atributo ea
      WHERE ea.entidade_tipo = v_origem AND ea.cardinalidade = 'multi'
      LIMIT 1;
      IF v_sql_expr IS NULL THEN CONTINUE; END IF;

      SELECT alias, db_col INTO v_alias, v_db_col FROM analytics._resolve_alias(v_sql_expr);
      SELECT * INTO v_target FROM analytics._target_for_alias(v_alias, p_entity_id, v_lead_id);
      v_t_table := v_target.target_table;
      v_t_where := v_target.where_clause;
      v_t_id    := v_target.target_id;
      v_fk_col  := v_target.fk_col;

      IF v_t_table IS NULL OR v_t_id IS NULL OR v_fk_col IS NULL THEN CONTINUE; END IF;

      v_existing_ids := ARRAY[]::bigint[];
      EXECUTE format('SELECT COALESCE(array_agg(id), ARRAY[]::bigint[]) FROM %s WHERE %s',
        v_t_table, v_t_where) INTO v_existing_ids USING v_t_id;

      v_kept_ids := ARRAY[]::bigint[];
      v_records := v_value_json;

      v_table_only := split_part(v_t_table, '.', 2);
      IF v_table_only = '' THEN v_table_only := v_t_table; END IF;

      FOR v_record IN SELECT * FROM jsonb_array_elements(v_records) LOOP
        v_rec_id := NULLIF(v_record ->> 'id', '')::bigint;
        v_valores := v_record -> 'valores';
        IF v_valores IS NULL OR jsonb_typeof(v_valores) <> 'object' THEN CONTINUE; END IF;

        IF v_rec_id IS NOT NULL THEN
          -- UPDATE existing record column-by-column (resilient)
          FOR v_field_code IN SELECT jsonb_object_keys(v_valores) LOOP
            v_attr_sql := NULL;
            SELECT ea.sql_expression INTO v_attr_sql
            FROM entidade_atributo ea
            WHERE ea.entidade_tipo = v_origem AND ea.code = v_field_code
            LIMIT 1;
            IF v_attr_sql IS NULL THEN CONTINUE; END IF;
            SELECT db_col INTO v_db_col FROM analytics._resolve_alias(v_attr_sql);
            v_field_value := v_valores ->> v_field_code;

            v_col_type := NULL;
            SELECT data_type INTO v_col_type
            FROM information_schema.columns
            WHERE table_schema = 'analytics' AND table_name = v_table_only AND column_name = v_db_col
            LIMIT 1;

            BEGIN
              IF v_col_type IS NULL OR v_col_type IN ('text','character varying','character','citext') THEN
                EXECUTE format('UPDATE %s SET %I = NULLIF($1, '''') WHERE id = $2', v_t_table, v_db_col)
                  USING v_field_value, v_rec_id;
              ELSE
                EXECUTE format('UPDATE %s SET %I = NULLIF($1, '''')::%s WHERE id = $2',
                  v_t_table, v_db_col, v_col_type)
                  USING v_field_value, v_rec_id;
              END IF;
            EXCEPTION WHEN OTHERS THEN
              RAISE NOTICE 'save_etapa_dados: ignorando campo %.% (rec=%): %',
                v_origem, v_field_code, v_rec_id, SQLERRM;
            END;
          END LOOP;
          v_kept_ids := v_kept_ids || v_rec_id;
        ELSE
          -- INSERT new record (resilient)
          v_cols_sql := format('%I', v_fk_col);
          v_vals_sql := quote_literal(v_t_id::text) || '::bigint';

          FOR v_field_code IN SELECT jsonb_object_keys(v_valores) LOOP
            v_attr_sql := NULL;
            SELECT ea.sql_expression INTO v_attr_sql
            FROM entidade_atributo ea
            WHERE ea.entidade_tipo = v_origem AND ea.code = v_field_code
            LIMIT 1;
            IF v_attr_sql IS NULL THEN CONTINUE; END IF;
            SELECT db_col INTO v_db_col FROM analytics._resolve_alias(v_attr_sql);
            v_field_value := v_valores ->> v_field_code;

            v_col_type := NULL;
            SELECT data_type INTO v_col_type
            FROM information_schema.columns
            WHERE table_schema = 'analytics' AND table_name = v_table_only AND column_name = v_db_col
            LIMIT 1;

            v_cols_sql := v_cols_sql || ',' || format('%I', v_db_col);
            IF v_field_value IS NULL OR v_field_value = '' THEN
              v_vals_sql := v_vals_sql || ',NULL';
            ELSIF v_col_type IS NULL OR v_col_type IN ('text','character varying','character','citext') THEN
              v_vals_sql := v_vals_sql || ',' || quote_literal(v_field_value);
            ELSE
              v_vals_sql := v_vals_sql || ',' || quote_literal(v_field_value) || '::' || v_col_type;
            END IF;
          END LOOP;

          v_insert_sql := format('INSERT INTO %s (%s) VALUES (%s) RETURNING id',
            v_t_table, v_cols_sql, v_vals_sql);

          BEGIN
            EXECUTE v_insert_sql INTO v_inserted_id;
            v_kept_ids := v_kept_ids || v_inserted_id;
          EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'save_etapa_dados: falha ao inserir % (SQL: %): %', v_origem, v_insert_sql, SQLERRM;
          END;
        END IF;
      END LOOP;

      -- Soft-delete records that were not kept
      IF array_length(v_existing_ids, 1) IS NOT NULL THEN
        DECLARE
          v_to_delete bigint[];
        BEGIN
          v_to_delete := ARRAY(SELECT unnest(v_existing_ids) EXCEPT SELECT unnest(v_kept_ids));
          IF array_length(v_to_delete, 1) IS NOT NULL THEN
            BEGIN
              EXECUTE format('UPDATE %s SET deletado = true WHERE id = ANY($1)', v_t_table)
                USING v_to_delete;
            EXCEPTION WHEN undefined_column THEN
              EXECUTE format('DELETE FROM %s WHERE id = ANY($1)', v_t_table) USING v_to_delete;
            END;
          END IF;
        END;
      END IF;

      CONTINUE;
    END IF;

    -- ============== SINGLE field ==============
    v_sql_expr := NULL;
    v_campo_entidade := NULL;
    v_campo_code := NULL;
    SELECT ea.entidade_tipo, ea.sql_expression, ea.code
    INTO v_campo_entidade, v_sql_expr, v_campo_code
    FROM entidade_atributo ea
    WHERE ea.code = v_key
    LIMIT 1;
    IF v_sql_expr IS NULL THEN CONTINUE; END IF;

    SELECT alias, db_col INTO v_alias, v_db_col FROM analytics._resolve_alias(v_sql_expr);
    IF v_db_col IS NULL THEN v_db_col := v_campo_code; END IF;
    SELECT * INTO v_target FROM analytics._target_for_alias(v_alias, p_entity_id, v_lead_id);
    IF v_target.target_table IS NULL OR v_target.target_id IS NULL THEN CONTINUE; END IF;

    IF jsonb_typeof(v_value_json) IN ('string','number','boolean') THEN
      v_value := v_value_json #>> '{}';
    ELSE
      v_value := p_dados ->> v_key;
    END IF;

    v_where_fixed := replace(v_target.where_clause, '$1', '$2');

    v_table_only := split_part(v_target.target_table, '.', 2);
    IF v_table_only = '' THEN v_table_only := v_target.target_table; END IF;

    v_col_type := NULL;
    SELECT data_type INTO v_col_type
    FROM information_schema.columns
    WHERE table_schema = 'analytics' AND table_name = v_table_only AND column_name = v_db_col
    LIMIT 1;

    BEGIN
      IF v_col_type IS NULL OR v_col_type IN ('text','character varying','character','citext') THEN
        EXECUTE format('UPDATE %s SET %I = NULLIF($1, '''') WHERE %s', v_target.target_table, v_db_col, v_where_fixed)
          USING v_value, v_target.target_id;
      ELSE
        EXECUTE format('UPDATE %s SET %I = NULLIF($1, '''')::%s WHERE %s',
          v_target.target_table, v_db_col, v_col_type, v_where_fixed)
          USING v_value, v_target.target_id;
      END IF;
    EXCEPTION
      WHEN undefined_column THEN
        IF v_campo_entidade = p_entidade_tipo AND p_entidade_tipo = 'won' THEN
          UPDATE wons_novo
          SET etapa_dados = coalesce(etapa_dados, '{}'::jsonb) || jsonb_build_object(v_key, v_value)
          WHERE id = p_entity_id AND deletado IS NOT TRUE;
        END IF;
      WHEN OTHERS THEN
        RAISE NOTICE 'save_etapa_dados: ignorando single % : %', v_key, SQLERRM;
    END;
  END LOOP;
END;
$function$;

-- 2) Update get_lookup_options to optionally include the currently selected value
DROP FUNCTION IF EXISTS public.get_lookup_options(bigint);
DROP FUNCTION IF EXISTS public.get_lookup_options(bigint, text);

CREATE OR REPLACE FUNCTION public.get_lookup_options(p_atributo_id bigint, p_selected_value text DEFAULT NULL)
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
  v_extra jsonb;
  v_extra_sql text;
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

  v_table := CASE v_source
    WHEN 'usuarios' THEN 'analytics.usuarios'
    WHEN 'produto'  THEN 'analytics.produto'
    WHEN 'time'     THEN 'analytics.time'
    ELSE NULL
  END;

  IF v_table IS NULL THEN
    RAISE EXCEPTION 'Source % not whitelisted', v_source;
  END IF;

  v_where := 'COALESCE(deletado, false) = false';

  FOR v_key, v_val IN SELECT * FROM jsonb_each(v_filter) LOOP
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

  BEGIN
    v_sql := format(
      'SELECT COALESCE(jsonb_agg(jsonb_build_object(''valor'', %I::text, ''label'', %I::text) ORDER BY %I), ''[]''::jsonb) FROM %s WHERE %s',
      v_value_col, v_label_col, v_order_by, v_table, v_where
    );
    EXECUTE v_sql INTO v_result;
  EXCEPTION WHEN undefined_column THEN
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
  END;

  v_result := COALESCE(v_result, '[]'::jsonb);

  -- If the selected value is not in the filtered set, append it
  IF p_selected_value IS NOT NULL AND p_selected_value <> '' THEN
    IF NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(v_result) elt
      WHERE elt->>'valor' = p_selected_value
    ) THEN
      BEGIN
        v_extra_sql := format(
          'SELECT jsonb_build_object(''valor'', %I::text, ''label'', %I::text) FROM %s WHERE %I::text = %L LIMIT 1',
          v_value_col, v_label_col, v_table, v_value_col, p_selected_value
        );
        EXECUTE v_extra_sql INTO v_extra;
        IF v_extra IS NOT NULL THEN
          v_result := v_result || jsonb_build_array(v_extra);
        END IF;
      EXCEPTION WHEN OTHERS THEN
        NULL;
      END;
    END IF;
  END IF;

  RETURN v_result;
END;
$function$;

-- 3) Fix metadata: upload action must point to link_comprovante (not link_pagamento)
UPDATE analytics.entidade_lista_config
SET acoes = (
  SELECT jsonb_agg(
    CASE
      WHEN elt->>'tipo' = 'upload'
        THEN jsonb_set(elt, '{campo}', '"link_comprovante"'::jsonb)
      ELSE elt
    END
  )
  FROM jsonb_array_elements(acoes) elt
)
WHERE entidade_origem = 'pagamento';

-- 4) Clean link_pagamento render_config (remove inherited upload metadata)
UPDATE analytics.entidade_atributo
SET render_config = jsonb_build_object(
  'display_mode', 'copy_link',
  'hide_on_create', true,
  'placeholder', 'Aguardando geração do link...'
),
ui_control = 'readonly_link',
editavel = false
WHERE entidade_tipo = 'pagamento' AND code = 'link_pagamento';

-- 5) Make sure link_comprovante render_config is correct
UPDATE analytics.entidade_atributo
SET render_config = jsonb_build_object(
  'bucket', 'comprovantes',
  'accept', 'image/*,application/pdf',
  'button_label', 'Anexar comprovante',
  'hide_on_create', true,
  'display_mode', 'inline_edit'
),
ui_control = 'file_upload',
editavel = true
WHERE entidade_tipo = 'pagamento' AND code = 'link_comprovante';