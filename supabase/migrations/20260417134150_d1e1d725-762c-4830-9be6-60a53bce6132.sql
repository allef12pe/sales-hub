-- 1) Reescreve get_etapa_dados com agrupamento multi_group
CREATE OR REPLACE FUNCTION public.get_etapa_dados(
  p_entidade_tipo text,
  p_entity_id bigint,
  p_status_id bigint
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'analytics'
AS $function$
DECLARE
  v_result jsonb := '[]'::jsonb;
  v_campo record;
  v_lead_id bigint;
  v_alias text;
  v_db_col text;
  v_target record;
  v_valor text;
  v_origem text;
  v_group_campos jsonb;
  v_group_registros jsonb;
  v_cols_csv text;
  v_select_cols text;
  v_min_count int;
  v_group_obrigatorio boolean;
  v_group_label text;
  v_grp record;
  v_field record;
  v_row_json jsonb;
  v_rec record;
  v_done_origens text[] := ARRAY[]::text[];
BEGIN
  PERFORM public.auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    SELECT lead_id INTO v_lead_id FROM wons_novo WHERE id = p_entity_id AND deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT lead_id INTO v_lead_id FROM reuniao_novo WHERE id = p_entity_id AND deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  END IF;

  -- ============ 1) SINGLE FIELDS ============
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
    WHERE sfc.entidade_tipo = p_entidade_tipo
      AND sfc.status_id = p_status_id
      AND ea.cardinalidade <> 'multi'
    ORDER BY sfc.ordem
  LOOP
    SELECT alias, db_col INTO v_alias, v_db_col FROM analytics._resolve_alias(v_campo.sql_expression);
    IF v_db_col IS NULL THEN v_db_col := v_campo.code; END IF;
    SELECT * INTO v_target FROM analytics._target_for_alias(v_alias, p_entity_id, v_lead_id);

    v_valor := NULL;
    IF v_target.target_table IS NOT NULL AND v_target.target_id IS NOT NULL THEN
      BEGIN
        EXECUTE format('SELECT %I::text FROM %s WHERE %s LIMIT 1',
          v_db_col, v_target.target_table, v_target.where_clause)
          INTO v_valor USING v_target.target_id;
      EXCEPTION WHEN undefined_column THEN v_valor := NULL;
      END;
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
      'valor', v_valor
    );
  END LOOP;

  -- ============ 2) MULTI -> GROUPS por entidade_origem ============
  FOR v_grp IN
    SELECT
      ea.entidade_tipo AS origem,
      MIN(sfc.ordem) AS grp_ordem,
      MAX(ea.min_count) AS min_count,
      bool_or(sfc.obrigatorio) AS any_obrigatorio
    FROM status_formulario_campo sfc
    JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
    WHERE sfc.entidade_tipo = p_entidade_tipo
      AND sfc.status_id = p_status_id
      AND ea.cardinalidade = 'multi'
    GROUP BY ea.entidade_tipo
    ORDER BY MIN(sfc.ordem)
  LOOP
    v_origem := v_grp.origem;
    v_min_count := COALESCE(v_grp.min_count, 0);
    v_group_obrigatorio := COALESCE(v_grp.any_obrigatorio, false) OR v_min_count > 0;
    v_group_label := initcap(replace(v_origem, '_', ' ')) || 's';

    -- Coleta os campos do grupo (ordenados)
    v_group_campos := '[]'::jsonb;
    v_select_cols := '';

    FOR v_field IN
      SELECT
        sfc.entidade_atributo_id, sfc.ordem, sfc.obrigatorio,
        ea.code, ea.label, ea.dado_tipo, ea.ui_control, ea.lookup_config,
        ea.sql_expression,
        coalesce((
          SELECT jsonb_agg(jsonb_build_object('valor', o.valor, 'label', o.label) ORDER BY o.ordem)
          FROM entidade_atributo_opcao o WHERE o.entidade_atributo_id = ea.id
        ), '[]'::jsonb) AS opcoes
      FROM status_formulario_campo sfc
      JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
      WHERE sfc.entidade_tipo = p_entidade_tipo
        AND sfc.status_id = p_status_id
        AND ea.cardinalidade = 'multi'
        AND ea.entidade_tipo = v_origem
      ORDER BY sfc.ordem
    LOOP
      SELECT alias, db_col INTO v_alias, v_db_col FROM analytics._resolve_alias(v_field.sql_expression);
      IF v_db_col IS NULL THEN v_db_col := v_field.code; END IF;

      v_group_campos := v_group_campos || jsonb_build_object(
        'entidade_atributo_id', v_field.entidade_atributo_id,
        'code', v_field.code,
        'label', v_field.label,
        'dado_tipo', v_field.dado_tipo,
        'ui_control', v_field.ui_control,
        'lookup_config', v_field.lookup_config,
        'obrigatorio', v_field.obrigatorio,
        'opcoes', v_field.opcoes,
        '_db_col', v_db_col
      );

      v_select_cols := v_select_cols ||
        format(', %I::text AS %I', v_db_col, v_field.code);
    END LOOP;

    -- Resolve target via alias do primeiro campo do grupo
    SELECT alias, db_col INTO v_alias, v_db_col
    FROM analytics._resolve_alias((
      SELECT ea.sql_expression FROM status_formulario_campo sfc
      JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
      WHERE sfc.entidade_tipo = p_entidade_tipo AND sfc.status_id = p_status_id
        AND ea.cardinalidade = 'multi' AND ea.entidade_tipo = v_origem
      ORDER BY sfc.ordem LIMIT 1
    ));
    SELECT * INTO v_target FROM analytics._target_for_alias(v_alias, p_entity_id, v_lead_id);

    v_group_registros := '[]'::jsonb;

    IF v_target.target_table IS NOT NULL
       AND v_target.target_id IS NOT NULL
       AND v_target.supports_multi
    THEN
      BEGIN
        FOR v_rec IN EXECUTE format(
          'SELECT id %s FROM %s WHERE %s ORDER BY id',
          v_select_cols, v_target.target_table, v_target.where_clause
        ) USING v_target.target_id
        LOOP
          -- Monta o objeto valores dinamicamente a partir dos campos do grupo
          v_row_json := '{}'::jsonb;
          DECLARE
            v_f jsonb;
            v_code text;
          BEGIN
            FOR v_f IN SELECT * FROM jsonb_array_elements(v_group_campos) LOOP
              v_code := v_f ->> 'code';
              v_row_json := v_row_json || jsonb_build_object(
                v_code,
                to_jsonb(row_to_json(v_rec) -> v_code)
              );
            END LOOP;
          END;

          -- Recompila usando hstore-like via row_to_json
          DECLARE
            v_rec_json jsonb := to_jsonb(v_rec);
            v_valores jsonb := '{}'::jsonb;
            v_f jsonb;
            v_code text;
          BEGIN
            FOR v_f IN SELECT * FROM jsonb_array_elements(v_group_campos) LOOP
              v_code := v_f ->> 'code';
              v_valores := v_valores || jsonb_build_object(v_code, v_rec_json -> v_code);
            END LOOP;

            v_group_registros := v_group_registros || jsonb_build_object(
              'id', (v_rec_json ->> 'id')::bigint,
              'valores', v_valores
            );
          END;
        END LOOP;
      EXCEPTION WHEN undefined_column THEN
        v_group_registros := '[]'::jsonb;
      END;
    END IF;

    -- Remove o helper interno _db_col antes de devolver
    SELECT jsonb_agg(c - '_db_col') INTO v_group_campos
    FROM jsonb_array_elements(v_group_campos) c;

    v_result := v_result || jsonb_build_object(
      'code', '__group_' || v_origem || '__',
      'label', v_group_label,
      'entidade_origem', v_origem,
      'cardinalidade', 'multi_group',
      'min_count', v_min_count,
      'ordem', v_grp.grp_ordem,
      'obrigatorio', v_group_obrigatorio,
      'campos', COALESCE(v_group_campos, '[]'::jsonb),
      'registros', v_group_registros
    );
  END LOOP;

  RETURN v_result;
END;
$function$;

-- 2) Cria get_proxima_etapa
CREATE OR REPLACE FUNCTION public.get_proxima_etapa(
  p_entidade_tipo text,
  p_status_id bigint
) RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'analytics'
AS $function$
DECLARE
  v_next bigint;
  v_ordem int;
BEGIN
  PERFORM public.auth_check_autenticacao();

  IF p_status_id IS NULL THEN RETURN NULL; END IF;

  IF p_entidade_tipo = 'won' THEN
    SELECT proxima_etapa INTO v_next FROM wons_status WHERE id = p_status_id;
    RETURN v_next;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT proxima_etapa INTO v_next FROM reuniao_status WHERE id = p_status_id;
    RETURN v_next;
  ELSIF p_entidade_tipo = 'lead' THEN
    SELECT ordem INTO v_ordem FROM lead_status WHERE id = p_status_id;
    IF v_ordem IS NULL THEN RETURN NULL; END IF;
    SELECT id INTO v_next FROM lead_status WHERE ordem = v_ordem + 1 ORDER BY id LIMIT 1;
    RETURN v_next;
  END IF;

  RETURN NULL;
END;
$function$;

-- 3) Drop legacy analytics versions (se existirem)
DROP FUNCTION IF EXISTS analytics.get_etapa_dados(text, bigint, bigint);
DROP FUNCTION IF EXISTS analytics.save_etapa_dados(text, bigint, jsonb);