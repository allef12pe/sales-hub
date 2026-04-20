
-- =========================================================
-- 1. Reescrever save_etapa_dados: resiliente a erros por campo
-- =========================================================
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
  v_attr record;
  v_cols_sql text;
  v_vals_sql text;
  v_insert_sql text;
  v_where_fixed text;
  v_col_type text;
  v_table_only text;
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
      SELECT ea.sql_expression INTO v_campo.sql_expression
      FROM entidade_atributo ea
      WHERE ea.entidade_tipo = v_origem AND ea.cardinalidade = 'multi'
      LIMIT 1;
      IF v_campo.sql_expression IS NULL THEN CONTINUE; END IF;

      SELECT alias, db_col INTO v_alias, v_db_col FROM analytics._resolve_alias(v_campo.sql_expression);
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
          -- UPDATE existing record column-by-column (resiliente)
          FOR v_field_code IN SELECT jsonb_object_keys(v_valores) LOOP
            SELECT ea.sql_expression INTO v_attr.sql_expression
            FROM entidade_atributo ea
            WHERE ea.entidade_tipo = v_origem AND ea.code = v_field_code
            LIMIT 1;
            IF v_attr.sql_expression IS NULL THEN CONTINUE; END IF;
            SELECT db_col INTO v_db_col FROM analytics._resolve_alias(v_attr.sql_expression);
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
          -- INSERT new record (resiliente)
          v_cols_sql := format('%I', v_fk_col);
          v_vals_sql := quote_literal(v_t_id::text) || '::bigint';

          FOR v_field_code IN SELECT jsonb_object_keys(v_valores) LOOP
            SELECT ea.sql_expression INTO v_attr.sql_expression
            FROM entidade_atributo ea
            WHERE ea.entidade_tipo = v_origem AND ea.code = v_field_code
            LIMIT 1;
            IF v_attr.sql_expression IS NULL THEN CONTINUE; END IF;
            SELECT db_col INTO v_db_col FROM analytics._resolve_alias(v_attr.sql_expression);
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
        IF v_campo.entidade_tipo = p_entidade_tipo AND p_entidade_tipo = 'won' THEN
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

-- =========================================================
-- 2. Ativar inline_edit em campos do form de WON e PAGAMENTO
-- =========================================================
UPDATE analytics.entidade_atributo
   SET render_config = COALESCE(render_config, '{}'::jsonb)
                     || '{"display_mode":"inline_edit"}'::jsonb
 WHERE entidade_tipo = 'won'
   AND code IN ('valor', 'data_won', 'closer_id', 'sdr_id', 'produto_id', 'lead_nome', 'lead_empresa', 'fechou_na_chamada', 'cashback');

UPDATE analytics.entidade_atributo
   SET render_config = COALESCE(render_config, '{}'::jsonb)
                     || '{"display_mode":"inline_edit"}'::jsonb
 WHERE entidade_tipo = 'pagamento'
   AND code IN ('forma_pagamento', 'valor_pagamento', 'parcelas');

-- =========================================================
-- 3. Atualizar campos_resumo do pagamento para exibir "Parcelas: 1"
-- =========================================================
UPDATE analytics.entidade_lista_config
   SET campos_resumo = '[
     {"campo":"forma_pagamento"},
     {"campo":"valor_pagamento"},
     {"campo":"parcelas","prefix":"Parcelas: "}
   ]'::jsonb
 WHERE entidade_origem = 'pagamento';
