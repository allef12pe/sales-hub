
-- 1. Nova tabela de junção
CREATE TABLE analytics.status_formulario_campo (
  id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entidade_tipo        TEXT NOT NULL,
  status_id            BIGINT NOT NULL,
  entidade_atributo_id BIGINT NOT NULL REFERENCES analytics.entidade_atributo(id),
  ordem                SMALLINT DEFAULT 0,
  obrigatorio          BOOLEAN DEFAULT false,
  UNIQUE(entidade_tipo, status_id, entidade_atributo_id)
);

-- 2. Coluna JSONB para dados dinâmicos
ALTER TABLE analytics.wons_novo ADD COLUMN IF NOT EXISTS etapa_dados JSONB DEFAULT '{}';

-- 3. RPC: get_status_formulario
CREATE OR REPLACE FUNCTION analytics.get_status_formulario(
  p_entidade_tipo TEXT,
  p_status_id BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics
AS $$
DECLARE
  v_result JSONB;
BEGIN
  PERFORM auth_check_autenticacao();

  SELECT jsonb_agg(
    jsonb_build_object(
      'entidade_atributo_id', sfc.entidade_atributo_id,
      'code', ea.code,
      'label', ea.label,
      'dado_tipo', ea.dado_tipo,
      'ordem', sfc.ordem,
      'obrigatorio', sfc.obrigatorio,
      'opcoes', COALESCE(
        (SELECT jsonb_agg(
           jsonb_build_object('valor', eao.valor, 'label', eao.label)
           ORDER BY eao.ordem
         )
         FROM entidade_atributo_opcao eao
         WHERE eao.entidade_atributo_id = ea.id
        ), '[]'::jsonb
      )
    ) ORDER BY sfc.ordem
  )
  INTO v_result
  FROM status_formulario_campo sfc
  JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
  WHERE sfc.entidade_tipo = p_entidade_tipo
    AND sfc.status_id = p_status_id;

  RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;

-- 4. RPC: get_etapa_dados
CREATE OR REPLACE FUNCTION analytics.get_etapa_dados(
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
  v_campos JSONB;
  v_etapa_dados JSONB;
  v_result JSONB := '[]'::jsonb;
  v_campo RECORD;
  v_valor TEXT;
BEGIN
  PERFORM auth_check_autenticacao();

  -- Get form schema
  v_campos := get_status_formulario(p_entidade_tipo, p_status_id);

  -- Get etapa_dados JSONB from entity
  IF p_entidade_tipo = 'won' THEN
    SELECT COALESCE(w.etapa_dados, '{}'::jsonb) INTO v_etapa_dados
    FROM wons_novo w WHERE w.id = p_entity_id AND w.deletado IS NOT TRUE;
  ELSE
    v_etapa_dados := '{}'::jsonb;
  END IF;

  -- For each campo, try to get value from real column or etapa_dados
  FOR v_campo IN SELECT * FROM jsonb_array_elements(v_campos) AS elem
  LOOP
    v_valor := NULL;

    -- Try real column first via sql_expression
    IF p_entidade_tipo = 'won' THEN
      BEGIN
        EXECUTE format(
          'SELECT (%s)::text FROM wons_novo WHERE id = $1 AND deletado IS NOT TRUE',
          (SELECT ea.sql_expression FROM entidade_atributo ea WHERE ea.code = (v_campo.elem->>'code') AND ea.entidade_tipo = p_entidade_tipo)
        ) INTO v_valor USING p_entity_id;
      EXCEPTION WHEN OTHERS THEN
        v_valor := NULL;
      END;
    END IF;

    -- Fallback to etapa_dados
    IF v_valor IS NULL THEN
      v_valor := v_etapa_dados->>((v_campo.elem->>'code'));
    END IF;

    v_result := v_result || jsonb_build_object(
      'code', v_campo.elem->>'code',
      'label', v_campo.elem->>'label',
      'dado_tipo', v_campo.elem->>'dado_tipo',
      'obrigatorio', (v_campo.elem->>'obrigatorio')::boolean,
      'opcoes', v_campo.elem->'opcoes',
      'valor', v_valor
    );
  END LOOP;

  RETURN v_result;
END;
$$;

-- 5. RPC: save_etapa_dados
CREATE OR REPLACE FUNCTION analytics.save_etapa_dados(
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
  v_sql_expr TEXT;
  v_extra JSONB := '{}'::jsonb;
  v_table TEXT;
BEGIN
  PERFORM auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    v_table := 'wons_novo';
  ELSIF p_entidade_tipo = 'lead' THEN
    v_table := 'leads_formulario';
  ELSIF p_entidade_tipo = 'reuniao' THEN
    v_table := 'reuniao_novo';
  ELSE
    RAISE EXCEPTION 'entidade_tipo inválido: %', p_entidade_tipo;
  END IF;

  FOR v_key, v_value IN SELECT * FROM jsonb_each_text(p_dados)
  LOOP
    -- Check if this code maps to a real column
    SELECT ea.sql_expression INTO v_sql_expr
    FROM entidade_atributo ea
    WHERE ea.code = v_key AND ea.entidade_tipo = p_entidade_tipo;

    IF v_sql_expr IS NOT NULL AND v_sql_expr NOT LIKE '%(%' THEN
      -- Simple column reference — update directly
      BEGIN
        EXECUTE format(
          'UPDATE %I SET %I = $1, updated_at = now() WHERE id = $2 AND deletado IS NOT TRUE',
          v_table, v_sql_expr
        ) USING v_value, p_entity_id;
      EXCEPTION WHEN OTHERS THEN
        -- If direct update fails, store in etapa_dados
        v_extra := v_extra || jsonb_build_object(v_key, v_value);
      END;
    ELSE
      -- Complex expression or no mapping — store in etapa_dados
      v_extra := v_extra || jsonb_build_object(v_key, v_value);
    END IF;
  END LOOP;

  -- Merge extra data into etapa_dados
  IF v_extra != '{}'::jsonb THEN
    EXECUTE format(
      'UPDATE %I SET etapa_dados = COALESCE(etapa_dados, ''{}''::jsonb) || $1, updated_at = now() WHERE id = $2 AND deletado IS NOT TRUE',
      v_table
    ) USING v_extra, p_entity_id;
  END IF;
END;
$$;

-- 6. RPC: upsert_status_formulario (admin)
CREATE OR REPLACE FUNCTION analytics.upsert_status_formulario(
  p_entidade_tipo TEXT,
  p_status_id BIGINT,
  p_campos JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics
AS $$
DECLARE
  v_campo RECORD;
BEGIN
  PERFORM auth_check_autenticacao();

  -- Delete existing fields for this status
  DELETE FROM status_formulario_campo
  WHERE entidade_tipo = p_entidade_tipo
    AND status_id = p_status_id;

  -- Insert new fields
  FOR v_campo IN SELECT * FROM jsonb_array_elements(p_campos) AS elem
  LOOP
    INSERT INTO status_formulario_campo (entidade_tipo, status_id, entidade_atributo_id, ordem, obrigatorio)
    VALUES (
      p_entidade_tipo,
      p_status_id,
      (v_campo.elem->>'entidade_atributo_id')::bigint,
      COALESCE((v_campo.elem->>'ordem')::smallint, 0),
      COALESCE((v_campo.elem->>'obrigatorio')::boolean, false)
    );
  END LOOP;
END;
$$;
