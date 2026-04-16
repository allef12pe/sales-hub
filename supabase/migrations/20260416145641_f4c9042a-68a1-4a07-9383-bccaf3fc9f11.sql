
-- 1. get_status_formulario — add entidade_origem
DROP FUNCTION IF EXISTS public.get_status_formulario(text, bigint);
CREATE OR REPLACE FUNCTION public.get_status_formulario(
  p_entidade_tipo text,
  p_status_id bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'analytics'
AS $$
DECLARE
  v_result jsonb;
BEGIN
  PERFORM public.auth_check_autenticacao();

  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'entidade_atributo_id', sfc.entidade_atributo_id,
      'code', ea.code,
      'label', ea.label,
      'dado_tipo', ea.dado_tipo,
      'ordem', sfc.ordem,
      'obrigatorio', sfc.obrigatorio,
      'entidade_origem', ea.entidade_tipo,
      'opcoes', coalesce((
        SELECT jsonb_agg(jsonb_build_object('valor', o.valor, 'label', o.label) ORDER BY o.ordem)
        FROM entidade_atributo_opcao o
        WHERE o.entidade_atributo_id = ea.id
      ), '[]'::jsonb)
    ) ORDER BY sfc.ordem
  ), '[]'::jsonb)
  INTO v_result
  FROM status_formulario_campo sfc
  JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
  WHERE sfc.entidade_tipo = p_entidade_tipo
    AND sfc.status_id = p_status_id;

  RETURN v_result;
END;
$$;

-- 2. get_etapa_dados — cross-entity resolution
DROP FUNCTION IF EXISTS public.get_etapa_dados(text, bigint, bigint);
CREATE OR REPLACE FUNCTION public.get_etapa_dados(
  p_entidade_tipo text,
  p_entity_id bigint,
  p_status_id bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'analytics'
AS $$
DECLARE
  v_result jsonb := '[]'::jsonb;
  v_campo record;
  v_valor text;
  v_lead_id bigint;
  v_db_col text;
BEGIN
  PERFORM public.auth_check_autenticacao();

  -- Resolve lead_id from the main entity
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
      ea.code,
      ea.label,
      ea.dado_tipo,
      ea.entidade_tipo AS entidade_origem,
      ea.sql_expression,
      sfc.ordem,
      sfc.obrigatorio,
      coalesce((
        SELECT jsonb_agg(jsonb_build_object('valor', o.valor, 'label', o.label) ORDER BY o.ordem)
        FROM entidade_atributo_opcao o
        WHERE o.entidade_atributo_id = ea.id
      ), '[]'::jsonb) AS opcoes
    FROM status_formulario_campo sfc
    JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
    WHERE sfc.entidade_tipo = p_entidade_tipo
      AND sfc.status_id = p_status_id
    ORDER BY sfc.ordem
  LOOP
    v_valor := NULL;
    -- Extract physical column from sql_expression (e.g. 'lp.budget' -> 'budget')
    v_db_col := COALESCE(NULLIF(split_part(v_campo.sql_expression, '.', 2), ''), v_campo.code);

    BEGIN
      IF v_campo.entidade_origem = 'won' THEN
        EXECUTE format('SELECT %I::text FROM wons_novo WHERE id = $1 AND deletado IS NOT TRUE', v_db_col)
          INTO v_valor USING p_entity_id;

      ELSIF v_campo.entidade_origem = 'lead' THEN
        IF v_lead_id IS NOT NULL THEN
          EXECUTE format('SELECT %I::text FROM leads_formulario WHERE id = $1', v_db_col)
            INTO v_valor USING v_lead_id;
        END IF;

      ELSIF v_campo.entidade_origem = 'lead_perfil' THEN
        IF v_lead_id IS NOT NULL THEN
          EXECUTE format('SELECT %I::text FROM lead_perfil WHERE lead_id = $1', v_db_col)
            INTO v_valor USING v_lead_id;
        END IF;

      ELSIF v_campo.entidade_origem = 'cliente' THEN
        EXECUTE format('SELECT %I::text FROM cliente WHERE won_id = $1', v_db_col)
          INTO v_valor USING p_entity_id;

      ELSIF v_campo.entidade_origem = 'pagamento' THEN
        EXECUTE format('SELECT %I::text FROM wons_pagamento WHERE won_id = $1 AND deletado IS NOT TRUE ORDER BY id LIMIT 1', v_db_col)
          INTO v_valor USING p_entity_id;

      ELSIF v_campo.entidade_origem = 'reuniao' THEN
        IF p_entidade_tipo = 'reuniao' THEN
          EXECUTE format('SELECT %I::text FROM reuniao_novo WHERE id = $1 AND deletado IS NOT TRUE', v_db_col)
            INTO v_valor USING p_entity_id;
        ELSIF v_lead_id IS NOT NULL THEN
          EXECUTE format('SELECT %I::text FROM reuniao_novo WHERE lead_id = $1 AND deletado IS NOT TRUE ORDER BY id DESC LIMIT 1', v_db_col)
            INTO v_valor USING v_lead_id;
        END IF;

      END IF;
    EXCEPTION WHEN undefined_column THEN
      v_valor := NULL;
    END;

    v_result := v_result || jsonb_build_object(
      'entidade_atributo_id', v_campo.entidade_atributo_id,
      'code', v_campo.code,
      'label', v_campo.label,
      'dado_tipo', v_campo.dado_tipo,
      'ordem', v_campo.ordem,
      'obrigatorio', v_campo.obrigatorio,
      'entidade_origem', v_campo.entidade_origem,
      'opcoes', v_campo.opcoes,
      'valor', v_valor
    );
  END LOOP;

  RETURN v_result;
END;
$$;

-- 3. save_etapa_dados — cross-entity write
DROP FUNCTION IF EXISTS public.save_etapa_dados(text, bigint, jsonb);
CREATE OR REPLACE FUNCTION public.save_etapa_dados(
  p_entidade_tipo text,
  p_entity_id bigint,
  p_dados jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'analytics'
AS $$
DECLARE
  v_key text;
  v_value text;
  v_campo record;
  v_lead_id bigint;
  v_db_col text;
  v_target_table text;
  v_where_clause text;
  v_target_id bigint;
BEGIN
  PERFORM public.auth_check_autenticacao();

  -- Resolve lead_id
  IF p_entidade_tipo = 'won' THEN
    SELECT lead_id INTO v_lead_id FROM wons_novo WHERE id = p_entity_id AND deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT lead_id INTO v_lead_id FROM reuniao_novo WHERE id = p_entity_id AND deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  END IF;

  FOR v_key IN SELECT jsonb_object_keys(p_dados)
  LOOP
    v_value := p_dados ->> v_key;

    -- Look up the attribute metadata
    SELECT ea.entidade_tipo, ea.sql_expression, ea.code
    INTO v_campo
    FROM entidade_atributo ea
    WHERE ea.code = v_key
    LIMIT 1;

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    v_db_col := COALESCE(NULLIF(split_part(v_campo.sql_expression, '.', 2), ''), v_campo.code);

    -- Determine target table and ID
    IF v_campo.entidade_tipo = 'won' THEN
      v_target_table := 'analytics.wons_novo';
      v_where_clause := 'id = $1 AND deletado IS NOT TRUE';
      v_target_id := p_entity_id;

    ELSIF v_campo.entidade_tipo = 'lead' THEN
      v_target_table := 'analytics.leads_formulario';
      v_where_clause := 'id = $1';
      v_target_id := v_lead_id;

    ELSIF v_campo.entidade_tipo = 'lead_perfil' THEN
      v_target_table := 'analytics.lead_perfil';
      v_where_clause := 'lead_id = $1';
      v_target_id := v_lead_id;

    ELSIF v_campo.entidade_tipo = 'cliente' THEN
      v_target_table := 'analytics.cliente';
      v_where_clause := 'won_id = $1';
      v_target_id := p_entity_id;

    ELSIF v_campo.entidade_tipo = 'pagamento' THEN
      v_target_table := 'analytics.wons_pagamento';
      v_where_clause := 'won_id = $1 AND deletado IS NOT TRUE';
      v_target_id := p_entity_id;

    ELSIF v_campo.entidade_tipo = 'reuniao' THEN
      v_target_table := 'analytics.reuniao_novo';
      IF p_entidade_tipo = 'reuniao' THEN
        v_where_clause := 'id = $1 AND deletado IS NOT TRUE';
        v_target_id := p_entity_id;
      ELSE
        CONTINUE; -- skip reuniao attrs when entity is not reuniao
      END IF;

    ELSE
      CONTINUE;
    END IF;

    IF v_target_id IS NULL THEN
      CONTINUE;
    END IF;

    BEGIN
      EXECUTE format('UPDATE %s SET %I = $1 WHERE %s', v_target_table, v_db_col, v_where_clause)
        USING v_value, v_target_id;
    EXCEPTION WHEN undefined_column THEN
      -- Column doesn't exist, store in etapa_dados jsonb if main entity
      IF v_campo.entidade_tipo = p_entidade_tipo THEN
        IF p_entidade_tipo = 'won' THEN
          UPDATE wons_novo
          SET etapa_dados = coalesce(etapa_dados, '{}'::jsonb) || jsonb_build_object(v_key, v_value)
          WHERE id = p_entity_id AND deletado IS NOT TRUE;
        END IF;
      END IF;
    END;
  END LOOP;
END;
$$;

-- 4. upsert_status_formulario — fix auth
DROP FUNCTION IF EXISTS public.upsert_status_formulario(text, bigint, jsonb);
CREATE OR REPLACE FUNCTION public.upsert_status_formulario(
  p_entidade_tipo text,
  p_status_id bigint,
  p_campos jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'analytics'
AS $$
DECLARE
  v_campo jsonb;
BEGIN
  PERFORM public.auth_check_autenticacao();

  DELETE FROM status_formulario_campo
  WHERE entidade_tipo = p_entidade_tipo
    AND status_id = p_status_id;

  FOR v_campo IN SELECT * FROM jsonb_array_elements(p_campos)
  LOOP
    INSERT INTO status_formulario_campo (entidade_tipo, status_id, entidade_atributo_id, ordem, obrigatorio)
    VALUES (
      p_entidade_tipo,
      p_status_id,
      (v_campo ->> 'entidade_atributo_id')::bigint,
      (v_campo ->> 'ordem')::int,
      coalesce((v_campo ->> 'obrigatorio')::boolean, false)
    );
  END LOOP;
END;
$$;
