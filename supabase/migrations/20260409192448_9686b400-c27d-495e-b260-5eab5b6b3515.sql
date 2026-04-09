
-- 1. Fix reuniao_status RPCs
DROP FUNCTION IF EXISTS public.get_reuniao_statuses();
CREATE OR REPLACE FUNCTION public.get_reuniao_statuses()
RETURNS TABLE(id bigint, label text, ordem smallint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT rs.id, rs.label, rs.ordem FROM analytics.reuniao_status rs ORDER BY rs.ordem;
$$;

DROP FUNCTION IF EXISTS public.upsert_reuniao_status(text, text, smallint, boolean);
CREATE OR REPLACE FUNCTION public.upsert_reuniao_status(p_id bigint DEFAULT NULL, p_label text DEFAULT '', p_ordem smallint DEFAULT 0)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF p_id IS NOT NULL AND p_id > 0 THEN
    UPDATE analytics.reuniao_status SET label=p_label, ordem=p_ordem WHERE id=p_id;
  ELSE
    INSERT INTO analytics.reuniao_status(label, ordem) VALUES (p_label, p_ordem);
  END IF;
END;
$$;

DROP FUNCTION IF EXISTS public.delete_reuniao_status(text);
CREATE OR REPLACE FUNCTION public.delete_reuniao_status(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM analytics.reuniao_status WHERE id = p_id;
END;
$$;

-- 2. Reorder RPCs
CREATE OR REPLACE FUNCTION public.reorder_lead_statuses(p_ids bigint[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE i int;
BEGIN
  FOR i IN 1..array_length(p_ids, 1) LOOP
    UPDATE analytics.lead_status SET ordem = i WHERE id = p_ids[i];
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.reorder_reuniao_statuses(p_ids bigint[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE i int;
BEGIN
  FOR i IN 1..array_length(p_ids, 1) LOOP
    UPDATE analytics.reuniao_status SET ordem = i WHERE id = p_ids[i];
  END LOOP;
END;
$$;

-- 3. Seed entidade_atributo
INSERT INTO analytics.entidade_atributo (code, label, entidade_tipo, dado_tipo, sql_expression) VALUES
  ('faturamento', 'Faturamento', 'lead', 'text', 'lf.faturamento'),
  ('possui100k', 'Possui 100k', 'lead', 'boolean', 'lf.possui100k'),
  ('source', 'Source', 'lead', 'text', 'lf.source'),
  ('campaign', 'Campanha', 'lead', 'text', 'lf.campaign'),
  ('step_submitted', 'Step Submitted', 'lead', 'numeric', 'lf.step_submitted'),
  ('step_completed', 'Step Completed', 'lead', 'numeric', 'lf.step_completed'),
  ('duplicado', 'Duplicado', 'lead', 'boolean', 'lf.duplicado')
ON CONFLICT DO NOTHING;

-- 4. Seed operators (valid: =, !=, >, >=, <, <=, in, not in, ilike, between, is null, is not null)
-- text: =, !=, ilike, is null, is not null
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='),('!='),('ilike'),('is null'),('is not null')) AS op(operador)
WHERE ea.dado_tipo = 'text' AND ea.entidade_tipo = 'lead'
ON CONFLICT DO NOTHING;

-- boolean: =, is null, is not null
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='),('is null'),('is not null')) AS op(operador)
WHERE ea.dado_tipo = 'boolean' AND ea.entidade_tipo = 'lead'
ON CONFLICT DO NOTHING;

-- numeric: =, !=, >, <, >=, <=, is null, is not null
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='),('!='),('>'),('>='),('>'),('<'),('<='),('is null'),('is not null')) AS op(operador)
WHERE ea.dado_tipo = 'numeric' AND ea.entidade_tipo = 'lead'
ON CONFLICT DO NOTHING;

-- 5. RPCs for segmentation
CREATE OR REPLACE FUNCTION public.get_entidade_atributos(p_entidade_tipo text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', ea.id,
      'code', ea.code,
      'label', ea.label,
      'dado_tipo', ea.dado_tipo,
      'operadores', (
        SELECT COALESCE(jsonb_agg(eao.operador ORDER BY eao.operador), '[]'::jsonb)
        FROM analytics.entidade_atributo_operador eao
        WHERE eao.entidade_atributo_id = ea.id
      )
    )
    ORDER BY ea.label
  ), '[]'::jsonb)
  FROM analytics.entidade_atributo ea
  WHERE ea.entidade_tipo = p_entidade_tipo AND ea.ativo = true;
$$;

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
    INSERT INTO analytics.segmentos(nome, descricao, entidade_tipo, ativo) VALUES (p_nome, p_descricao, p_entidade_tipo, p_ativo) RETURNING id INTO v_seg_id;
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

CREATE OR REPLACE FUNCTION public.get_segmento_detalhes(p_id bigint)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT jsonb_build_object(
    'id', s.id, 'nome', s.nome, 'descricao', s.descricao, 'entidade_tipo', s.entidade_tipo, 'ativo', s.ativo,
    'grupos', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object('id', sg.id, 'ordem', sg.ordem, 'condicoes', (
          SELECT COALESCE(jsonb_agg(
            jsonb_build_object('id', sc.id, 'atributo_id', sc.entidade_atributo_id, 'operador', sc.operador, 'valor', sc.valor_json)
            ORDER BY sc.id
          ), '[]'::jsonb) FROM analytics.segmentos_condicoes sc WHERE sc.grupo_id = sg.id
        )) ORDER BY sg.ordem
      ), '[]'::jsonb) FROM analytics.segmentos_grupos sg WHERE sg.segmento_id = s.id
    )
  ) FROM analytics.segmentos s WHERE s.id = p_id;
$$;

-- Fix get_segmentos_list
DROP FUNCTION IF EXISTS public.get_segmentos_list();
CREATE OR REPLACE FUNCTION public.get_segmentos_list()
RETURNS TABLE(id bigint, nome text, descricao text, entidade_tipo text, ativo boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT s.id, s.nome::text, s.descricao::text, s.entidade_tipo::text, s.ativo FROM analytics.segmentos s ORDER BY s.nome;
$$;
