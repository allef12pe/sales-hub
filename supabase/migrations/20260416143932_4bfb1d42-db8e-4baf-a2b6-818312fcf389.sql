DROP FUNCTION IF EXISTS public.get_etapa_dados(text, bigint, bigint);

CREATE OR REPLACE FUNCTION public.get_etapa_dados(
  p_entidade_tipo TEXT,
  p_entity_id BIGINT,
  p_status_id BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics
AS $$
DECLARE
  v_result JSONB := '[]'::jsonb;
  v_campo  RECORD;
  v_valor  TEXT;
  v_code   TEXT;
  v_db_col TEXT;
  v_sql    TEXT;
  v_etapa_dados JSONB;
  v_attr_entidade TEXT;
  v_target_table TEXT;
  v_target_id BIGINT;
  v_lead_id BIGINT;
BEGIN
  PERFORM auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    SELECT w.lead_id INTO v_lead_id
    FROM analytics.wons_novo w
    WHERE w.id = p_entity_id AND w.deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT r.lead_id INTO v_lead_id
    FROM analytics.reuniao_novo r
    WHERE r.id = p_entity_id AND r.deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  END IF;

  FOR v_campo IN
    SELECT
      sfc.entidade_atributo_id,
      ea.code,
      ea.label,
      ea.dado_tipo,
      ea.sql_expression,
      sfc.ordem,
      sfc.obrigatorio,
      ea.entidade_tipo AS attr_entidade_tipo,
      COALESCE(
        (
          SELECT jsonb_agg(jsonb_build_object('valor', o.valor, 'label', o.label) ORDER BY o.ordem)
          FROM analytics.entidade_atributo_opcao o
          WHERE o.entidade_atributo_id = ea.id
        ),
        '[]'::jsonb
      ) AS opcoes
    FROM analytics.status_formulario_campo sfc
    JOIN analytics.entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
    WHERE sfc.entidade_tipo = p_entidade_tipo
      AND sfc.status_id = p_status_id
    ORDER BY sfc.ordem
  LOOP
    v_valor := NULL;
    v_attr_entidade := v_campo.attr_entidade_tipo;
    v_code := v_campo.code;
    v_db_col := COALESCE(NULLIF(split_part(v_campo.sql_expression, '.', 2), ''), v_campo.code);
    v_target_table := NULL;
    v_target_id := NULL;

    IF v_attr_entidade = 'won' THEN
      IF p_entidade_tipo = 'won' THEN
        v_target_table := 'analytics.wons_novo';
        v_target_id := p_entity_id;
      END IF;
    ELSIF v_attr_entidade = 'lead' THEN
      v_target_table := 'analytics.leads_formulario';
      v_target_id := v_lead_id;
    ELSIF v_attr_entidade = 'reuniao' THEN
      IF p_entidade_tipo = 'reuniao' THEN
        v_target_table := 'analytics.reuniao_novo';
        v_target_id := p_entity_id;
      ELSIF p_entidade_tipo = 'won' THEN
        v_target_table := 'analytics.reuniao_novo';
        SELECT r.id INTO v_target_id
        FROM analytics.reuniao_novo r
        WHERE r.lead_id = v_lead_id AND r.deletado IS NOT TRUE
        ORDER BY r.created_at DESC
        LIMIT 1;
      END IF;
    ELSIF v_attr_entidade = 'lead_perfil' THEN
      IF v_lead_id IS NOT NULL THEN
        v_target_table := 'analytics.lead_perfil';
        SELECT lp.id INTO v_target_id
        FROM analytics.lead_perfil lp
        WHERE lp.lead_id = v_lead_id AND lp.deletado IS NOT TRUE
        ORDER BY lp.created_at DESC
        LIMIT 1;
      END IF;
    ELSIF v_attr_entidade = 'cliente' THEN
      IF v_lead_id IS NOT NULL THEN
        v_target_table := 'analytics.cliente';
        SELECT cl.id INTO v_target_id
        FROM analytics.cliente cl
        WHERE cl.lead_id = v_lead_id
        ORDER BY cl.created_at DESC
        LIMIT 1;
      END IF;
    ELSIF v_attr_entidade = 'pagamento' THEN
      IF p_entidade_tipo = 'won' THEN
        v_target_table := 'analytics.wons_pagamento';
        SELECT pg.id INTO v_target_id
        FROM analytics.wons_pagamento pg
        WHERE pg.won_id = p_entity_id AND pg.deletado IS NOT TRUE
        ORDER BY pg.created_at DESC
        LIMIT 1;
      END IF;
    END IF;

    IF v_target_table IS NOT NULL AND v_target_id IS NOT NULL THEN
      BEGIN
        v_sql := format('SELECT (%I)::text FROM %s WHERE id = $1', v_db_col, v_target_table);
        EXECUTE v_sql INTO v_valor USING v_target_id;
      EXCEPTION WHEN undefined_column THEN
        v_valor := NULL;
      END;
    END IF;

    IF v_valor IS NULL AND v_attr_entidade = p_entidade_tipo THEN
      IF p_entidade_tipo = 'won' THEN
        SELECT w.etapa_dados INTO v_etapa_dados
        FROM analytics.wons_novo w
        WHERE w.id = p_entity_id;

        IF v_etapa_dados IS NOT NULL THEN
          v_valor := v_etapa_dados ->> v_code;
        END IF;
      END IF;
    END IF;

    v_result := v_result || jsonb_build_object(
      'entidade_atributo_id', v_campo.entidade_atributo_id,
      'code', v_campo.code,
      'label', v_campo.label,
      'dado_tipo', v_campo.dado_tipo,
      'ordem', v_campo.ordem,
      'obrigatorio', v_campo.obrigatorio,
      'opcoes', v_campo.opcoes,
      'valor', v_valor,
      'entidade_origem', v_attr_entidade
    );
  END LOOP;

  RETURN v_result;
END;
$$;

DROP FUNCTION IF EXISTS public.save_etapa_dados(text, bigint, jsonb);

CREATE OR REPLACE FUNCTION public.save_etapa_dados(
  p_entidade_tipo TEXT,
  p_entity_id BIGINT,
  p_dados JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics
AS $$
DECLARE
  v_key TEXT;
  v_value TEXT;
  v_attr_entidade TEXT;
  v_code TEXT;
  v_db_col TEXT;
  v_sql_expression TEXT;
  v_lead_id BIGINT;
  v_target_table TEXT;
  v_target_id BIGINT;
  v_extra JSONB := '{}'::jsonb;
BEGIN
  PERFORM auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    SELECT w.lead_id INTO v_lead_id
    FROM analytics.wons_novo w
    WHERE w.id = p_entity_id AND w.deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT r.lead_id INTO v_lead_id
    FROM analytics.reuniao_novo r
    WHERE r.id = p_entity_id AND r.deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  END IF;

  FOR v_key, v_value IN SELECT * FROM jsonb_each_text(p_dados)
  LOOP
    SELECT ea.entidade_tipo, ea.code, ea.sql_expression
    INTO v_attr_entidade, v_code, v_sql_expression
    FROM analytics.entidade_atributo ea
    WHERE ea.code = v_key
    LIMIT 1;

    IF v_attr_entidade IS NULL THEN
      v_extra := v_extra || jsonb_build_object(v_key, v_value);
      CONTINUE;
    END IF;

    v_db_col := COALESCE(NULLIF(split_part(v_sql_expression, '.', 2), ''), v_code);
    v_target_table := NULL;
    v_target_id := NULL;

    IF v_attr_entidade = 'won' AND p_entidade_tipo = 'won' THEN
      v_target_table := 'analytics.wons_novo';
      v_target_id := p_entity_id;
    ELSIF v_attr_entidade = 'lead' THEN
      v_target_table := 'analytics.leads_formulario';
      v_target_id := v_lead_id;
    ELSIF v_attr_entidade = 'reuniao' THEN
      IF p_entidade_tipo = 'reuniao' THEN
        v_target_table := 'analytics.reuniao_novo';
        v_target_id := p_entity_id;
      ELSIF p_entidade_tipo = 'won' THEN
        v_target_table := 'analytics.reuniao_novo';
        SELECT r.id INTO v_target_id
        FROM analytics.reuniao_novo r
        WHERE r.lead_id = v_lead_id AND r.deletado IS NOT TRUE
        ORDER BY r.created_at DESC
        LIMIT 1;
      END IF;
    ELSIF v_attr_entidade = 'lead_perfil' THEN
      v_target_table := 'analytics.lead_perfil';
      SELECT lp.id INTO v_target_id
      FROM analytics.lead_perfil lp
      WHERE lp.lead_id = v_lead_id AND lp.deletado IS NOT TRUE
      ORDER BY lp.created_at DESC
      LIMIT 1;
    ELSIF v_attr_entidade = 'cliente' THEN
      v_target_table := 'analytics.cliente';
      SELECT cl.id INTO v_target_id
      FROM analytics.cliente cl
      WHERE cl.lead_id = v_lead_id
      ORDER BY cl.created_at DESC
      LIMIT 1;
    ELSIF v_attr_entidade = 'pagamento' AND p_entidade_tipo = 'won' THEN
      v_target_table := 'analytics.wons_pagamento';
      SELECT pg.id INTO v_target_id
      FROM analytics.wons_pagamento pg
      WHERE pg.won_id = p_entity_id AND pg.deletado IS NOT TRUE
      ORDER BY pg.created_at DESC
      LIMIT 1;
    END IF;

    IF v_target_table IS NOT NULL AND v_target_id IS NOT NULL THEN
      BEGIN
        EXECUTE format('UPDATE %s SET %I = $1 WHERE id = $2', v_target_table, v_db_col)
        USING v_value, v_target_id;
      EXCEPTION WHEN undefined_column THEN
        IF v_attr_entidade = p_entidade_tipo THEN
          v_extra := v_extra || jsonb_build_object(v_key, v_value);
        END IF;
      WHEN OTHERS THEN
        IF v_attr_entidade = p_entidade_tipo THEN
          v_extra := v_extra || jsonb_build_object(v_key, v_value);
        END IF;
      END;
    ELSE
      IF v_attr_entidade = p_entidade_tipo THEN
        v_extra := v_extra || jsonb_build_object(v_key, v_value);
      END IF;
    END IF;
  END LOOP;

  IF v_extra != '{}'::jsonb AND p_entidade_tipo = 'won' THEN
    UPDATE analytics.wons_novo
    SET etapa_dados = COALESCE(etapa_dados, '{}'::jsonb) || v_extra,
        updated_at = now()
    WHERE id = p_entity_id AND deletado IS NOT TRUE;
  END IF;
END;
$$;