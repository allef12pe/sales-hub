
-- Fix reorder_lead_statuses: two-pass to bypass UNIQUE on ordem
CREATE OR REPLACE FUNCTION public.reorder_lead_statuses(p_ids bigint[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  i int;
BEGIN
  IF p_ids IS NULL OR array_length(p_ids, 1) IS NULL THEN
    RETURN;
  END IF;
  -- Pass 1: set to unique negative values
  FOR i IN 1..array_length(p_ids, 1) LOOP
    UPDATE analytics.lead_status SET ordem = -i WHERE id = p_ids[i];
  END LOOP;
  -- Pass 2: set final positive values
  FOR i IN 1..array_length(p_ids, 1) LOOP
    UPDATE analytics.lead_status SET ordem = i WHERE id = p_ids[i];
  END LOOP;
END;
$$;

-- Fix reorder_reuniao_statuses: two-pass to bypass UNIQUE on ordem
CREATE OR REPLACE FUNCTION public.reorder_reuniao_statuses(p_ids bigint[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  i int;
BEGIN
  IF p_ids IS NULL OR array_length(p_ids, 1) IS NULL THEN
    RETURN;
  END IF;
  -- Pass 1: set to unique negative values
  FOR i IN 1..array_length(p_ids, 1) LOOP
    UPDATE analytics.reuniao_status SET ordem = -i WHERE id = p_ids[i];
  END LOOP;
  -- Pass 2: set final positive values
  FOR i IN 1..array_length(p_ids, 1) LOOP
    UPDATE analytics.reuniao_status SET ordem = i WHERE id = p_ids[i];
  END LOOP;
END;
$$;

-- Fix upsert_segmento_completo: add ordem to conditions
CREATE OR REPLACE FUNCTION public.upsert_segmento_completo(
  p_id bigint DEFAULT NULL,
  p_nome text DEFAULT '',
  p_descricao text DEFAULT '',
  p_entidade_tipo text DEFAULT 'lead',
  p_ativo boolean DEFAULT true,
  p_grupos jsonb DEFAULT '[]'::jsonb
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seg_id bigint;
  v_grupo jsonb;
  v_grupo_id bigint;
  v_cond jsonb;
  v_user_id bigint;
  v_cond_ordem int;
BEGIN
  SELECT id INTO v_user_id FROM analytics.usuarios WHERE auth_id = auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não encontrado para auth_id %', auth.uid();
  END IF;

  IF p_id IS NOT NULL AND p_id > 0 THEN
    UPDATE analytics.segmentos
    SET nome = p_nome, descricao = p_descricao, entidade_tipo = p_entidade_tipo, ativo = p_ativo, updated_at = now()
    WHERE id = p_id;
    v_seg_id := p_id;
    DELETE FROM analytics.segmentos_condicoes WHERE grupo_id IN (SELECT id FROM analytics.segmentos_grupos WHERE segmento_id = v_seg_id);
    DELETE FROM analytics.segmentos_grupos WHERE segmento_id = v_seg_id;
  ELSE
    INSERT INTO analytics.segmentos(nome, descricao, entidade_tipo, ativo, created_by)
    VALUES (p_nome, p_descricao, p_entidade_tipo, p_ativo, v_user_id)
    RETURNING id INTO v_seg_id;
  END IF;

  FOR v_grupo IN SELECT * FROM jsonb_array_elements(p_grupos) LOOP
    INSERT INTO analytics.segmentos_grupos(segmento_id, ordem)
    VALUES (v_seg_id, COALESCE((v_grupo->>'ordem')::int, 0))
    RETURNING id INTO v_grupo_id;

    v_cond_ordem := 0;
    FOR v_cond IN SELECT * FROM jsonb_array_elements(COALESCE(v_grupo->'condicoes', '[]'::jsonb)) LOOP
      v_cond_ordem := v_cond_ordem + 1;
      INSERT INTO analytics.segmentos_condicoes(grupo_id, entidade_atributo_id, operador, valor_json, ordem)
      VALUES (v_grupo_id, (v_cond->>'atributo_id')::bigint, v_cond->>'operador', to_jsonb(v_cond->>'valor'), v_cond_ordem);
    END LOOP;
  END LOOP;

  RETURN v_seg_id;
END;
$$;
