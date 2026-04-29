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
  v_rows_affected integer;
  v_link_comprovante_received boolean := false;
  v_link_comprovante_persisted boolean := false;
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
      v_origem := regexp_replace(v_key, '^__group_(.+)__$', '\1');

      IF v_origem IS NULL OR v_origem = '' OR v_origem = v_key THEN
        v_errors := v_errors || format('Grupo inválido recebido em save_etapa_dados: %s', v_key);
        CONTINUE;
      END IF;

      v_sql_expr := NULL;
      SELECT ea.sql_expression INTO v_sql_expr
      FROM entidade_atributo ea
      WHERE ea.entidade_tipo = v_origem AND ea.cardinalidade = 'multi'
      LIMIT 1;

      IF v_sql_expr IS NULL THEN
        v_errors := v_errors || format('Metadata do grupo não encontrada para %s', v_origem);
        CONTINUE;
      END IF;

      SELECT alias, db_col INTO v_alias, v_db_col FROM analytics._resolve_alias(v_sql_expr);
      SELECT * INTO v_target FROM analytics._target_for_alias(v_alias, p_entity_id, v_lead_id);
      v_t_table := v_target.target_table;
      v_t_where := v_target.where_clause;
      v_t_id := v_target.target_id;
      v_fk_col := v_target.fk_col;

      IF v_t_table IS NULL OR v_t_id IS NULL OR v_fk_col IS NULL THEN
        v_errors := v_errors || format('Destino inválido para grupo %s', v_origem);
        CONTINUE;
      END IF;

      v_existing_ids := ARRAY[]::bigint[];
      EXECUTE format('SELECT COALESCE(array_agg(id), ARRAY[]::bigint[]) FROM %s WHERE %s',
        v_t_table, replace(v_t_where, '%', '%%')) INTO v_existing_ids USING v_t_id;

      v_kept_ids := ARRAY[]::bigint[];
      v_records := v_value_json;

      v_table_only := split_part(v_t_table, '.', 2);
      IF v_table_only = '' THEN v_table_only := v_t_table; END IF;

      FOR v_record IN SELECT * FROM jsonb_array_elements(v_records) LOOP
        v_rec_id := NULLIF(v_record ->> 'id', '')::bigint;
        v_valores := v_record -> 'valores';
        IF v_valores IS NULL OR jsonb_typeof(v_valores) <> 'object' THEN CONTINUE; END IF;

        IF coalesce(nullif(btrim(v_valores ->> 'link_comprovante'), ''), '') <> '' THEN
          v_link_comprovante_received := true;
        END IF;

        IF v_rec_id IS NOT NULL THEN
          -- UPDATE branch (unchanged)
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
                EXECUTE format('UPDATE %s SET %I = CAST(NULLIF($1, '''') AS %s) WHERE id = $2', v_t_table, v_db_col, v_cast_type)
                  USING v_field_value, v_rec_id;
              END IF;

              GET DIAGNOSTICS v_rows_affected = ROW_COUNT;
              IF v_rows_affected = 0 AND v_field_code = 'link_comprovante' AND coalesce(nullif(btrim(v_field_value), ''), '') <> '' THEN
                v_errors := v_errors || format(
                  'Nenhum registro de %s foi encontrado para id=%s ao aplicar %s',
                  v_origem,
                  coalesce(v_rec_id::text, 'null'),
                  v_field_code
                );
              ELSIF v_field_code = 'link_comprovante' AND coalesce(nullif(btrim(v_field_value), ''), '') <> '' THEN
                v_link_comprovante_persisted := true;
              END IF;
            EXCEPTION WHEN OTHERS THEN
              v_errors := v_errors || format('Falha ao atualizar %s.%s (rec=%s): %s',
                v_origem, v_field_code, v_rec_id, SQLERRM);
            END;
          END LOOP;
          v_kept_ids := v_kept_ids || v_rec_id;
        ELSE
          -- INSERT branch (FIX: omit empty values so column DEFAULT applies)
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

            -- FIX 23502: skip empty/null values entirely so column DEFAULT
            -- (e.g. pago=false, parcelas=1, sinal=false) applies and
            -- NOT NULL constraints are respected.
            IF v_field_value IS NULL OR v_field_value = '' THEN
              CONTINUE;
            END IF;

            v_col_type := NULL;
            v_col_udt := NULL;
            SELECT data_type, udt_name INTO v_col_type, v_col_udt
            FROM information_schema.columns
            WHERE table_schema = 'analytics' AND table_name = v_table_only AND column_name = v_db_col
            LIMIT 1;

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
            IF v_cast_type IS NULL OR v_cast_type IN ('text','character varying','character','citext','varchar','char') THEN
              v_vals_sql := v_vals_sql || ',' || quote_literal(v_field_value);
            ELSE
              v_vals_sql := v_vals_sql || ',CAST(' || quote_literal(v_field_value) || ' AS ' || v_cast_type || ')';
            END IF;
          END LOOP;

          v_insert_sql := format('INSERT INTO %s (%s) VALUES (%s) RETURNING id',
            v_t_table, v_cols_sql, v_vals_sql);

          BEGIN
            EXECUTE v_insert_sql INTO v_inserted_id;
            IF v_inserted_id IS NOT NULL THEN
              v_kept_ids := v_kept_ids || v_inserted_id;
              IF coalesce(nullif(btrim(v_valores ->> 'link_comprovante'), ''), '') <> '' THEN
                v_link_comprovante_persisted := true;
              END IF;
            END IF;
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

    -- Single field branch (unchanged)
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

    v_where_fixed := replace(replace(v_target.where_clause, '$1', '$2'), '%', '%%');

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
        EXECUTE format('UPDATE %s SET %I = CAST(NULLIF($1, '''') AS %s) WHERE %s', v_target.target_table, v_db_col, v_cast_type, v_where_fixed)
          USING v_value, v_target.target_id;
      END IF;

      GET DIAGNOSTICS v_rows_affected = ROW_COUNT;
      IF v_rows_affected = 0 AND v_key = 'link_comprovante' AND coalesce(nullif(btrim(v_value), ''), '') <> '' THEN
        v_errors := v_errors || 'link_comprovante foi recebido, mas não encontrou registro para persistência';
      ELSIF v_key = 'link_comprovante' AND coalesce(nullif(btrim(v_value), ''), '') <> '' THEN
        v_link_comprovante_persisted := true;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      IF v_key = 'link_comprovante' THEN
        v_errors := v_errors || format('Falha ao atualizar link_comprovante: %s', SQLERRM);
      ELSE
        v_errors := v_errors || format('Falha ao atualizar valor: %s', SQLERRM);
      END IF;
    END;
  END LOOP;

  IF v_link_comprovante_received AND NOT v_link_comprovante_persisted THEN
    v_errors := v_errors || 'link_comprovante foi recebido, mas não foi persistido em analytics.wons_pagamento';
  END IF;

  IF array_length(v_errors, 1) IS NOT NULL THEN
    RAISE EXCEPTION 'save_etapa_dados: %', array_to_string(v_errors, ' | ');
  END IF;
END;
$function$;