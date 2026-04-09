DROP FUNCTION IF EXISTS public.upsert_segmento_completo(bigint, text, text, text, boolean, jsonb);

CREATE OR REPLACE FUNCTION public.upsert_segmento_completo(
  p_id bigint DEFAULT NULL, p_nome text DEFAULT '', p_descricao text DEFAULT '',
  p_entidade_tipo text DEFAULT 'lead', p_ativo boolean DEFAULT true, p_grupos jsonb DEFAULT '[]'::jsonb
) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_seg_id bigint; v_grupo jsonb; v_grupo_id bigint; v_cond jsonb;
BEGIN
  IF p_id IS NOT NULL AND p_id > 0 THEN
    UPDATE analytics.segmentos SET nome=p_nome, descricao=p_descricao, entidade_tipo=p_entidade_tipo, ativo=p_ativo, updated_at=now() WHERE id=p_id;
    v_seg_id := p_id;
    DELETE FROM analytics.segmentos_condicoes WHERE grupo_id IN (SELECT id FROM analytics.segmentos_grupos WHERE segmento_id = v_seg_id);
    DELETE FROM analytics.segmentos_grupos WHERE segmento_id = v_seg_id;
  ELSE
    INSERT INTO analytics.segmentos(nome, descricao, entidade_tipo, ativo, created_by)
    VALUES (p_nome, p_descricao, p_entidade_tipo, p_ativo, auth.uid())
    RETURNING id INTO v_seg_id;
  END IF;
  FOR v_grupo IN SELECT * FROM jsonb_array_elements(p_grupos) LOOP
    INSERT INTO analytics.segmentos_grupos(segmento_id, ordem) VALUES (v_seg_id, COALESCE((v_grupo->>'ordem')::int, 0)) RETURNING id INTO v_grupo_id;
    FOR v_cond IN SELECT * FROM jsonb_array_elements(COALESCE(v_grupo->'condicoes', '[]'::jsonb)) LOOP
      INSERT INTO analytics.segmentos_condicoes(grupo_id, entidade_atributo_id, operador, valor_json)
      VALUES (v_grupo_id, (v_cond->>'atributo_id')::bigint, v_cond->>'operador', to_jsonb(v_cond->>'valor'));
    END LOOP;
  END LOOP;
  RETURN v_seg_id;
END;
$$;