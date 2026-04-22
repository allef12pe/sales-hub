DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'analytics'
      AND table_name = 'wons_pagamento'
      AND column_name = 'comprovante_url'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'analytics'
      AND table_name = 'wons_pagamento'
      AND column_name = 'link_comprovante'
  ) THEN
    EXECUTE 'ALTER TABLE analytics.wons_pagamento RENAME COLUMN comprovante_url TO link_comprovante';
  END IF;
END $$;

ALTER TABLE analytics.wons_pagamento
ADD COLUMN IF NOT EXISTS link_comprovante text;

DROP FUNCTION IF EXISTS public.get_won_pagamentos(bigint);
CREATE OR REPLACE FUNCTION public.get_won_pagamentos(p_won_id bigint)
RETURNS TABLE(
  id bigint,
  won_id bigint,
  forma_pagamento text,
  valor numeric,
  parcelas integer,
  sinal boolean,
  link_gerado text,
  pago boolean,
  validado boolean,
  link_comprovante text,
  deletado boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
  SELECT
    wp.id::bigint,
    wp.won_id::bigint,
    wp.forma_pagamento::text,
    wp.valor,
    wp.parcelas::integer,
    wp.sinal,
    wp.link_pagamento::text,
    wp.pago,
    wp.validado,
    NULLIF(wp.link_comprovante, '')::text,
    COALESCE(wp.deletado, false) AS deletado,
    wp.created_at
  FROM analytics.wons_pagamento wp
  WHERE wp.won_id = p_won_id
  ORDER BY COALESCE(wp.deletado, false) ASC, wp.created_at ASC;
END;
$function$;

DROP FUNCTION IF EXISTS public.save_etapa_dados(text, bigint, jsonb);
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
  v_col_udt text;
  v_cast_type text;
  v_table_only text;
  v_sql_expr text;
  v_attr_sql text;
  v_campo_entidade text;
  v_campo_code text;
  v_errors text[] := ARRAY[]::text[];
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
            v_col_udt := NULL;
            SELECT data_type, udt_name INTO v_col_type, v_col_udt
            FROM information_schema.columns
            WHERE table_schema = 'analytics' AND table_name = v_table_only AND column_name = v_db_col
            LIMIT 1;

            IF v_field_code = 'link_comprovante' AND (v_field_value IS NULL OR btrim(v_field_value) = '') THEN
              CONTINUE;
            END IF;

            IF v_col_type IS NULL THEN
              v_errors := v_errors || format('Coluna ausente para %s.%s em analytics.%s', v_origem, v_field_code, v_table_only);
              CONTINUE;
            END IF;

            IF v_col_type = 'USER-DEFINED' THEN
              v_cast_type := v_col_udt;
            ELSE
              v_cast_type := v_col_type;
            END IF;

            BEGIN
              IF v_cast_type IS NULL OR v_cast_type IN ('text','character varying','character','citext','varchar','char') THEN
                EXECUTE format('UPDATE %s SET %I = NULLIF($1, '''') WHERE id = $2', v_t_table, v_db_col)
                  USING v_field_value, v_rec_id;
              ELSE
                EXECUTE format('UPDATE %s SET %I = CAST(NULLIF($1, '''') AS %s) WHERE id = $2',
                  v_t_table, v_db_col, v_cast_type)
                  USING v_field_value, v_rec_id;
              END IF;
            EXCEPTION WHEN OTHERS THEN
              v_errors := v_errors || format('Falha ao atualizar %s.%s (rec=%s): %s',
                v_origem, v_field_code, v_rec_id, SQLERRM);
            END;
          END LOOP;
          v_kept_ids := v_kept_ids || v_rec_id;
        ELSE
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
            v_col_udt := NULL;
            SELECT data_type, udt_name INTO v_col_type, v_col_udt
            FROM information_schema.columns
            WHERE table_schema = 'analytics' AND table_name = v_table_only AND column_name = v_db_col
            LIMIT 1;

            IF v_field_code = 'link_comprovante' AND (v_field_value IS NULL OR btrim(v_field_value) = '') THEN
              CONTINUE;
            END IF;

            IF v_col_type IS NULL THEN
              v_errors := v_errors || format('Coluna ausente para %s.%s em analytics.%s', v_origem, v_field_code, v_table_only);
              CONTINUE;
            END IF;

            IF v_col_type = 'USER-DEFINED' THEN
              v_cast_type := v_col_udt;
            ELSE
              v_cast_type := v_col_type;
            END IF;

            v_cols_sql := v_cols_sql || ',' || format('%I', v_db_col);
            IF v_field_value IS NULL OR v_field_value = '' THEN
              v_vals_sql := v_vals_sql || ',NULL';
            ELSIF v_cast_type IS NULL OR v_cast_type IN ('text','character varying','character','citext','varchar','char') THEN
              v_vals_sql := v_vals_sql || ',' || quote_literal(v_field_value);
            ELSE
              v_vals_sql := v_vals_sql || ',CAST(' || quote_literal(v_field_value) || ' AS ' || v_cast_type || ')';
            END IF;
          END LOOP;

          v_insert_sql := format('INSERT INTO %s (%s) VALUES (%s) RETURNING id',
            v_t_table, v_cols_sql, v_vals_sql);

          BEGIN
            EXECUTE v_insert_sql INTO v_inserted_id;
            v_kept_ids := v_kept_ids || v_inserted_id;
          EXCEPTION WHEN OTHERS THEN
            v_errors := v_errors || format('Falha ao inserir %s: %s', v_origem, SQLERRM);
          END;
        END IF;
      END LOOP;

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
    v_col_udt := NULL;
    SELECT data_type, udt_name INTO v_col_type, v_col_udt
    FROM information_schema.columns
    WHERE table_schema = 'analytics' AND table_name = v_table_only AND column_name = v_db_col
    LIMIT 1;

    IF v_key = 'link_comprovante' AND (v_value IS NULL OR btrim(v_value) = '') THEN
      CONTINUE;
    END IF;

    IF v_col_type IS NULL THEN
      v_errors := v_errors || format('Coluna ausente para %s em analytics.%s', v_key, v_table_only);
      CONTINUE;
    END IF;

    IF v_col_type = 'USER-DEFINED' THEN
      v_cast_type := v_col_udt;
    ELSE
      v_cast_type := v_col_type;
    END IF;

    BEGIN
      IF v_cast_type IS NULL OR v_cast_type IN ('text','character varying','character','citext','varchar','char') THEN
        EXECUTE format('UPDATE %s SET %I = NULLIF($1, '''') WHERE %s', v_target.target_table, v_db_col, v_where_fixed)
          USING v_value, v_target.target_id;
      ELSE
        EXECUTE format('UPDATE %s SET %I = CAST(NULLIF($1, '''') AS %s) WHERE %s',
          v_target.target_table, v_db_col, v_cast_type, v_where_fixed)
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
        v_errors := v_errors || format('Falha ao atualizar %s: %s', v_key, SQLERRM);
    END;
  END LOOP;

  IF array_length(v_errors, 1) IS NOT NULL THEN
    RAISE EXCEPTION 'save_etapa_dados: %', array_to_string(v_errors, ' | ');
  END IF;
END;
$function$;