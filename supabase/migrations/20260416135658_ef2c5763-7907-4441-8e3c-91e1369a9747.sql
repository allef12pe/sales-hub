
DROP FUNCTION IF EXISTS public.get_etapa_dados(text, bigint, bigint);

CREATE OR REPLACE FUNCTION public.get_etapa_dados(
  p_entidade_tipo TEXT,
  p_entity_id     BIGINT,
  p_status_id     BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_result JSONB := '[]'::jsonb;
  v_campo  RECORD;
  v_valor  TEXT;
  v_col    TEXT;
  v_sql    TEXT;
  v_etapa_dados JSONB;
  v_attr_entidade TEXT;
  v_target_table TEXT;
  v_target_id    BIGINT;
  v_lead_id      BIGINT;
BEGIN
  PERFORM auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    SELECT w.lead_id INTO v_lead_id FROM analytics.wons_novo w WHERE w.id = p_entity_id;
  END IF;

  FOR v_campo IN
    SELECT
      sfc.entidade_atributo_id,
      ea.code,
      ea.label,
      ea.dado_tipo,
      sfc.ordem,
      sfc.obrigatorio,
      ea.entidade_tipo AS attr_entidade_tipo,
      COALESCE(
        (SELECT jsonb_agg(jsonb_build_object('valor', o.valor, 'label', o.label) ORDER BY o.ordem)
         FROM analytics.entidade_atributo_opcao o WHERE o.entidade_atributo_id = ea.id),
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
    v_col := v_campo.code;

    -- Resolve target table and id
    IF v_attr_entidade = p_entidade_tipo OR v_attr_entidade = 'won' AND p_entidade_tipo = 'won' THEN
      IF p_entidade_tipo = 'won' THEN v_target_table := 'analytics.wons_novo';
      ELSIF p_entidade_tipo = 'lead' THEN v_target_table := 'analytics.leads_formulario';
      ELSIF p_entidade_tipo = 'reuniao' THEN v_target_table := 'analytics.reuniao_novo';
      END IF;
      v_target_id := p_entity_id;
    ELSIF v_attr_entidade = 'lead' AND p_entidade_tipo = 'won' THEN
      v_target_table := 'analytics.leads_formulario';
      v_target_id := v_lead_id;
    ELSIF v_attr_entidade = 'reuniao' AND p_entidade_tipo = 'won' THEN
      v_target_table := 'analytics.reuniao_novo';
      SELECT r.id INTO v_target_id
      FROM analytics.reuniao_novo r
      WHERE r.lead_id = v_lead_id AND r.deletado IS NOT TRUE
      ORDER BY r.created_at DESC LIMIT 1;
    ELSE
      v_target_table := NULL;
      v_target_id := NULL;
    END IF;

    -- Try real column
    IF v_target_table IS NOT NULL AND v_target_id IS NOT NULL THEN
      BEGIN
        v_sql := format('SELECT (%I)::text FROM %s WHERE id = $1', v_col, v_target_table);
        EXECUTE v_sql INTO v_valor USING v_target_id;
      EXCEPTION WHEN undefined_column THEN
        v_valor := NULL;
      END;
    END IF;

    -- Fallback to etapa_dados JSONB
    IF v_valor IS NULL AND v_attr_entidade = p_entidade_tipo THEN
      IF p_entidade_tipo = 'won' THEN
        SELECT w.etapa_dados INTO v_etapa_dados FROM analytics.wons_novo w WHERE w.id = p_entity_id;
      END IF;
      IF v_etapa_dados IS NOT NULL THEN
        v_valor := v_etapa_dados ->> v_col;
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
