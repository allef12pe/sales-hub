-- 1) Fix save_etapa_dados: replace `record` declarations with text variables
CREATE OR REPLACE FUNCTION analytics.save_etapa_dados(
  p_entidade_tipo text,
  p_entity_id bigint,
  p_dados jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics, public
AS $$
DECLARE
  v_key text;
  v_val jsonb;
  v_sql_expr text;
  v_dado_tipo text;
  v_cardinalidade text;
  v_entidade_origem text;
  v_attr_id bigint;
  v_text text;
  v_lead_id bigint;
  v_won_id bigint;
  v_pag_id bigint;
  v_reg jsonb;
  v_reg_id bigint;
  v_reg_valores jsonb;
  v_reg_key text;
  v_reg_val jsonb;
  v_reg_text text;
  v_reg_attr_sql text;
  v_reg_attr_tipo text;
BEGIN
  PERFORM analytics.auth_check_autenticacao();

  -- Resolve lead_id and won_id depending on entity type
  IF p_entidade_tipo = 'won' THEN
    v_won_id := p_entity_id;
    SELECT lead_id INTO v_lead_id FROM analytics.wons_novo WHERE id = v_won_id;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT lead_id INTO v_lead_id FROM analytics.reuniao_novo WHERE id = p_entity_id;
  END IF;

  FOR v_key, v_val IN SELECT * FROM jsonb_each(COALESCE(p_dados, '{}'::jsonb)) LOOP
    -- Resolve attribute metadata for top-level key (could be a single field or a multi_group code)
    SELECT ea.sql_expression, ea.dado_tipo, ea.cardinalidade, ea.entidade_origem, ea.id
      INTO v_sql_expr, v_dado_tipo, v_cardinalidade, v_entidade_origem, v_attr_id
      FROM analytics.entidade_atributo ea
     WHERE ea.code = v_key
       AND (ea.entidade_tipo = p_entidade_tipo OR ea.entidade_tipo IN ('lead_perfil','cliente','pagamento','contrato'))
     ORDER BY (ea.entidade_tipo = p_entidade_tipo) DESC
     LIMIT 1;

    IF v_sql_expr IS NULL THEN
      CONTINUE;
    END IF;

    -- Multi-group (e.g. pagamentos) — value is an array of records
    IF v_cardinalidade = 'multi_group' THEN
      IF v_entidade_origem = 'pagamento' AND v_won_id IS NOT NULL THEN
        FOR v_reg IN SELECT * FROM jsonb_array_elements(v_val) LOOP
          v_reg_id := NULLIF(v_reg->>'id','')::bigint;
          v_reg_valores := COALESCE(v_reg->'valores','{}'::jsonb);

          IF v_reg_id IS NULL THEN
            INSERT INTO analytics.wons_pagamento(won_id) VALUES (v_won_id)
              RETURNING id INTO v_pag_id;
          ELSE
            v_pag_id := v_reg_id;
          END IF;

          FOR v_reg_key, v_reg_val IN SELECT * FROM jsonb_each(v_reg_valores) LOOP
            SELECT ea.sql_expression, ea.dado_tipo
              INTO v_reg_attr_sql, v_reg_attr_tipo
              FROM analytics.entidade_atributo ea
             WHERE ea.code = v_reg_key AND ea.entidade_tipo = 'pagamento'
             LIMIT 1;
            IF v_reg_attr_sql IS NULL THEN CONTINUE; END IF;
            -- sql_expression like 'pg.<col>' → extract column
            v_reg_text := CASE WHEN jsonb_typeof(v_reg_val) = 'string' THEN v_reg_val#>>'{}' ELSE v_reg_val::text END;
            EXECUTE format(
              'UPDATE analytics.wons_pagamento SET %I = %L::%s WHERE id = $1',
              split_part(v_reg_attr_sql, '.', 2),
              NULLIF(v_reg_text, ''),
              CASE v_reg_attr_tipo
                WHEN 'numeric' THEN 'numeric'
                WHEN 'integer' THEN 'integer'
                WHEN 'bigint' THEN 'bigint'
                WHEN 'boolean' THEN 'boolean'
                WHEN 'date' THEN 'date'
                WHEN 'timestamptz' THEN 'timestamptz'
                ELSE 'text'
              END
            ) USING v_pag_id;
          END LOOP;
        END LOOP;
      END IF;
      CONTINUE;
    END IF;

    -- Single-value field
    v_text := CASE WHEN jsonb_typeof(v_val) = 'string' THEN v_val#>>'{}' ELSE v_val::text END;

    -- sql_expression formats:
    --  w.<col>  → wons_novo
    --  lp.<col> → lead_perfil
    --  l.<col>  → leads_formulario
    --  c.<col>  → cliente
    --  ct.<col> → contrato
    DECLARE
      v_alias text := split_part(v_sql_expr, '.', 1);
      v_col   text := split_part(v_sql_expr, '.', 2);
      v_cast  text := CASE v_dado_tipo
        WHEN 'numeric' THEN 'numeric'
        WHEN 'integer' THEN 'integer'
        WHEN 'bigint' THEN 'bigint'
        WHEN 'boolean' THEN 'boolean'
        WHEN 'date' THEN 'date'
        WHEN 'timestamptz' THEN 'timestamptz'
        ELSE 'text'
      END;
    BEGIN
      IF v_alias = 'w' AND v_won_id IS NOT NULL THEN
        EXECUTE format('UPDATE analytics.wons_novo SET %I = %L::%s WHERE id = $1', v_col, NULLIF(v_text,''), v_cast) USING v_won_id;
      ELSIF v_alias = 'lp' AND v_lead_id IS NOT NULL THEN
        INSERT INTO analytics.lead_perfil(lead_id) VALUES (v_lead_id) ON CONFLICT (lead_id) DO NOTHING;
        EXECUTE format('UPDATE analytics.lead_perfil SET %I = %L::%s WHERE lead_id = $1', v_col, NULLIF(v_text,''), v_cast) USING v_lead_id;
      ELSIF v_alias = 'l' AND v_lead_id IS NOT NULL THEN
        EXECUTE format('UPDATE analytics.leads_formulario SET %I = %L::%s WHERE id = $1', v_col, NULLIF(v_text,''), v_cast) USING v_lead_id;
      ELSIF v_alias = 'c' AND v_won_id IS NOT NULL THEN
        INSERT INTO analytics.cliente(won_id) VALUES (v_won_id) ON CONFLICT (won_id) DO NOTHING;
        EXECUTE format('UPDATE analytics.cliente SET %I = %L::%s WHERE won_id = $1', v_col, NULLIF(v_text,''), v_cast) USING v_won_id;
      ELSIF v_alias = 'ct' AND v_won_id IS NOT NULL THEN
        INSERT INTO analytics.contrato(won_id) VALUES (v_won_id) ON CONFLICT (won_id) DO NOTHING;
        EXECUTE format('UPDATE analytics.contrato SET %I = %L::%s WHERE won_id = $1', v_col, NULLIF(v_text,''), v_cast) USING v_won_id;
      ELSIF v_alias = 'r' AND p_entidade_tipo = 'reuniao' THEN
        EXECUTE format('UPDATE analytics.reuniao_novo SET %I = %L::%s WHERE id = $1', v_col, NULLIF(v_text,''), v_cast) USING p_entity_id;
      END IF;
    END;
  END LOOP;
END;
$$;

-- 2) link_comprovante: file upload, hide_on_create, button label
UPDATE analytics.entidade_atributo
SET ui_control = 'file_upload',
    editavel = true,
    render_config = COALESCE(render_config, '{}'::jsonb)
                    || jsonb_build_object(
                      'bucket','comprovantes',
                      'accept','image/*,application/pdf',
                      'button_label','Anexar comprovante',
                      'hide_on_create', true
                    )
WHERE entidade_tipo='pagamento' AND code='link_comprovante';

-- 3) link_pagamento: readonly link with copy button, hide_on_create
UPDATE analytics.entidade_atributo
SET ui_control = 'readonly_link',
    editavel = false,
    render_config = COALESCE(render_config, '{}'::jsonb)
                    || jsonb_build_object(
                      'display_mode','copy_link',
                      'placeholder','Aguardando geração do link...',
                      'hide_on_create', true
                    )
WHERE entidade_tipo='pagamento' AND code='link_pagamento';

-- 4) Make both fields optional in status_formulario_campo
UPDATE analytics.status_formulario_campo sfc
SET obrigatorio = false
WHERE sfc.entidade_atributo_id IN (
  SELECT id FROM analytics.entidade_atributo
   WHERE entidade_tipo='pagamento' AND code IN ('link_comprovante','link_pagamento')
);

-- 5) Add lock_edit action to pagamento lista_config
UPDATE analytics.entidade_lista_config
SET acoes = (
  CASE
    WHEN acoes IS NULL THEN '[{"tipo":"lock_edit","label":"Somente leitura"}]'::jsonb
    WHEN NOT (acoes @> '[{"tipo":"lock_edit"}]'::jsonb)
      THEN acoes || '[{"tipo":"lock_edit","label":"Somente leitura"}]'::jsonb
    ELSE acoes
  END
)
WHERE entidade_origem='pagamento';