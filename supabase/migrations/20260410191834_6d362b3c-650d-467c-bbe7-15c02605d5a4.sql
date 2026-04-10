
-- 0. Allow 'enum' in dado_tipo check constraint
ALTER TABLE analytics.entidade_atributo DROP CONSTRAINT entidade_atributo_dado_tipo_chk;
ALTER TABLE analytics.entidade_atributo ADD CONSTRAINT entidade_atributo_dado_tipo_chk
  CHECK (dado_tipo = ANY (ARRAY['text','numeric','boolean','date','timestamptz','uuid','enum']));

-- 1. Create enum options table
CREATE TABLE IF NOT EXISTS analytics.entidade_atributo_opcao (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entidade_atributo_id bigint NOT NULL REFERENCES analytics.entidade_atributo(id) ON DELETE CASCADE,
  valor text NOT NULL,
  label text NOT NULL,
  ordem int DEFAULT 0
);

-- 2. Update faturamento to enum type
UPDATE analytics.entidade_atributo SET dado_tipo = 'enum' WHERE code = 'faturamento' AND entidade_tipo = 'lead';

-- 3. Seed faturamento options
INSERT INTO analytics.entidade_atributo_opcao (entidade_atributo_id, valor, label, ordem)
SELECT ea.id, v.valor, v.label, v.ordem
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES 
  ('ATE 50 MIL', 'Até 50 mil', 1),
  ('50 A 100MIL', '50 a 100 mil', 2),
  ('100 A 250 MIL', '100 a 250 mil', 3),
  ('250 A 500 MIL', '250 a 500 mil', 4),
  ('500 MIL A 1 MILHAO', '500 mil a 1 milhão', 5),
  ('1 A 5 MILHOES', '1 a 5 milhões', 6),
  ('5 A 25 MILHOES', '5 a 25 milhões', 7),
  ('25 A 50 MILHOES', '25 a 50 milhões', 8),
  ('+50 MILHOES', '+50 milhões', 9),
  ('NAO TEM', 'Não tem', 10)
) AS v(valor, label, ordem)
WHERE ea.code = 'faturamento' AND ea.entidade_tipo = 'lead';

-- 4. Update get_entidade_atributos to include enum options
CREATE OR REPLACE FUNCTION public.get_entidade_atributos(p_entidade_tipo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', ea.id,
      'code', ea.code,
      'label', ea.label,
      'dado_tipo', ea.dado_tipo,
      'operadores', (
        SELECT jsonb_agg(eao.operador ORDER BY eao.id)
        FROM analytics.entidade_atributo_operacao eao
        WHERE eao.entidade_atributo_id = ea.id
      ),
      'opcoes', CASE
        WHEN ea.dado_tipo = 'enum' THEN (
          SELECT jsonb_agg(
            jsonb_build_object('valor', o.valor, 'label', o.label)
            ORDER BY o.ordem
          )
          FROM analytics.entidade_atributo_opcao o
          WHERE o.entidade_atributo_id = ea.id
        )
        ELSE NULL
      END
    )
    ORDER BY ea.id
  )
  INTO result
  FROM analytics.entidade_atributo ea
  WHERE ea.entidade_tipo = p_entidade_tipo;

  RETURN COALESCE(result, '[]'::jsonb);
END;
$$;

-- 5. Drop ALL existing overloads of get_leads_paginated
DROP FUNCTION IF EXISTS public.get_leads_paginated(bigint, int, int, text, text, text, bigint[], bigint[], bigint, text, text);

-- 6. Recreate get_leads_paginated with p_filters
CREATE OR REPLACE FUNCTION public.get_leads_paginated(
  p_usuario_id bigint,
  p_limit int DEFAULT 25,
  p_offset int DEFAULT 0,
  p_search text DEFAULT NULL,
  p_campaign text DEFAULT NULL,
  p_source text DEFAULT NULL,
  p_sdr_ids bigint[] DEFAULT NULL,
  p_time_ids bigint[] DEFAULT NULL,
  p_status_id bigint DEFAULT NULL,
  p_sort_field text DEFAULT 'created_at',
  p_sort_dir text DEFAULT 'desc',
  p_filters jsonb DEFAULT NULL
)
RETURNS TABLE(
  id bigint, created_at timestamptz, nome text, email text, telefone text,
  empresa text, faturamento text, source text, source_name text,
  campaign text, lead_number bigint, nutshell_lead_id bigint,
  status_id bigint, status_name text, sdr_id bigint, sdr_name text,
  closer_id bigint, possui100k boolean, step_submitted int, total_count bigint
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id      bigint;
  v_nutshell_id  bigint;
  v_is_privileged boolean;
  v_search_lower text;
  v_search_num   bigint;
  v_all_user_ids bigint[];
  v_filter_rec   jsonb;
  v_filter_code  text;
  v_filter_op    text;
  v_filter_val   text;
  v_extra_where  text := '';
BEGIN
  SELECT u.role_id, u.nutshell_id INTO v_role_id, v_nutshell_id
  FROM analytics.usuarios u WHERE u.id = p_usuario_id;

  v_is_privileged := v_role_id IN (3, 4, 5);

  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_search_lower := lower(trim(p_search));
    BEGIN v_search_num := v_search_lower::bigint; EXCEPTION WHEN OTHERS THEN v_search_num := NULL; END;
  END IF;

  IF p_sdr_ids IS NOT NULL OR p_time_ids IS NOT NULL THEN
    SELECT array_agg(DISTINCT uid) INTO v_all_user_ids
    FROM (
      SELECT unnest(p_sdr_ids) AS uid
      UNION
      SELECT tm.usuario_id FROM analytics.time_membros tm WHERE p_time_ids IS NOT NULL AND tm.time_id = ANY(p_time_ids)
    ) sub
    WHERE uid IS NOT NULL;
  END IF;

  -- Build dynamic filter conditions
  IF p_filters IS NOT NULL AND jsonb_array_length(p_filters) > 0 THEN
    FOR v_filter_rec IN SELECT * FROM jsonb_array_elements(p_filters) LOOP
      v_filter_code := v_filter_rec->>'code';
      v_filter_op := v_filter_rec->>'operador';
      v_filter_val := v_filter_rec->>'valor';

      CASE v_filter_code
        WHEN 'nome' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.nome IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.nome IS NOT NULL';
          ELSIF v_filter_op = 'like' THEN v_extra_where := v_extra_where || ' AND lower(lf.nome) LIKE ' || quote_literal('%' || lower(v_filter_val) || '%');
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lower(lf.nome) = ' || quote_literal(lower(v_filter_val));
          ELSIF v_filter_op = '!=' THEN v_extra_where := v_extra_where || ' AND lower(lf.nome) != ' || quote_literal(lower(v_filter_val));
          END IF;
        WHEN 'email' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.email IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.email IS NOT NULL';
          ELSIF v_filter_op = 'like' THEN v_extra_where := v_extra_where || ' AND lower(lf.email) LIKE ' || quote_literal('%' || lower(v_filter_val) || '%');
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lower(lf.email) = ' || quote_literal(lower(v_filter_val));
          END IF;
        WHEN 'telefone' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.telefone IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.telefone IS NOT NULL';
          ELSIF v_filter_op = 'like' THEN v_extra_where := v_extra_where || ' AND lf.telefone LIKE ' || quote_literal('%' || v_filter_val || '%');
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lf.telefone = ' || quote_literal(v_filter_val);
          END IF;
        WHEN 'empresa' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.empresa IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.empresa IS NOT NULL';
          ELSIF v_filter_op = 'like' THEN v_extra_where := v_extra_where || ' AND lower(lf.empresa) LIKE ' || quote_literal('%' || lower(v_filter_val) || '%');
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lower(lf.empresa) = ' || quote_literal(lower(v_filter_val));
          END IF;
        WHEN 'faturamento' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.faturamento IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.faturamento IS NOT NULL';
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lf.faturamento = ' || quote_literal(v_filter_val);
          ELSIF v_filter_op = '!=' THEN v_extra_where := v_extra_where || ' AND lf.faturamento != ' || quote_literal(v_filter_val);
          END IF;
        WHEN 'campaign' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.campaign IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.campaign IS NOT NULL';
          ELSIF v_filter_op = 'like' THEN v_extra_where := v_extra_where || ' AND lower(lf.campaign) LIKE ' || quote_literal('%' || lower(v_filter_val) || '%');
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lf.campaign = ' || quote_literal(v_filter_val);
          END IF;
        WHEN 'source_tag' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.source_tag IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.source_tag IS NOT NULL';
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lf.source_tag = ' || quote_literal(v_filter_val);
          END IF;
        WHEN 'possui100k' THEN
          IF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lf.possui100k = ' || v_filter_val;
          END IF;
        WHEN 'created_at' THEN
          IF v_filter_op = '>=' THEN v_extra_where := v_extra_where || ' AND lf.created_at >= ' || quote_literal(v_filter_val) || '::timestamptz';
          ELSIF v_filter_op = '<=' THEN v_extra_where := v_extra_where || ' AND lf.created_at <= ' || quote_literal(v_filter_val) || '::timestamptz';
          ELSIF v_filter_op = '>' THEN v_extra_where := v_extra_where || ' AND lf.created_at > ' || quote_literal(v_filter_val) || '::timestamptz';
          ELSIF v_filter_op = '<' THEN v_extra_where := v_extra_where || ' AND lf.created_at < ' || quote_literal(v_filter_val) || '::timestamptz';
          END IF;
        WHEN 'lead_number' THEN
          IF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lf."leadNumber" = ' || v_filter_val;
          ELSIF v_filter_op = '>' THEN v_extra_where := v_extra_where || ' AND lf."leadNumber" > ' || v_filter_val;
          ELSIF v_filter_op = '<' THEN v_extra_where := v_extra_where || ' AND lf."leadNumber" < ' || v_filter_val;
          END IF;
        ELSE NULL;
      END CASE;
    END LOOP;
  END IF;

  -- Use EXECUTE for dynamic WHERE if we have filters, otherwise static query
  IF v_extra_where <> '' THEN
    RETURN QUERY EXECUTE format(
      'SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
        lf.faturamento::text, lf.source_tag::text, src.nome::text, lf.campaign::text, lf."leadNumber",
        lf.nutshell_lead_id, lf.status_id, ls.status::text,
        lf.sdr_id, u_sdr.nome::text, lf.closer_id, lf.possui100k, lf.step_submitted::int,
        count(*) OVER()::bigint
      FROM analytics.leads_formulario lf
      LEFT JOIN analytics.lead_status ls ON ls.id = lf.status_id
      LEFT JOIN analytics.sources src ON src.tag = lf.source_tag
      LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
      WHERE ($1 OR lf.sdr_id = $2 OR lf.assignee_id = $2)
        AND ($3 IS NULL OR lower(lf.nome) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.email) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.telefone) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.empresa) LIKE ''%%'' || $3 || ''%%'' OR ($4 IS NOT NULL AND lf."leadNumber" = $4))
        AND ($5 IS NULL OR lf.campaign = $5)
        AND ($6 IS NULL OR lf.source_tag = $6)
        AND ($7::bigint[] IS NULL OR lf.sdr_id = ANY($7))
        AND ($8 IS NULL OR lf.status_id = $8) %s
      ORDER BY
        CASE WHEN $9 = ''created_at'' AND $10 = ''desc'' THEN lf.created_at END DESC NULLS LAST,
        CASE WHEN $9 = ''created_at'' AND $10 = ''asc''  THEN lf.created_at END ASC NULLS LAST,
        CASE WHEN $9 = ''nome'' AND $10 = ''asc''  THEN lf.nome END ASC NULLS LAST,
        CASE WHEN $9 = ''nome'' AND $10 = ''desc'' THEN lf.nome END DESC NULLS LAST,
        CASE WHEN $9 = ''lead_number'' AND $10 = ''desc'' THEN lf."leadNumber" END DESC NULLS LAST,
        CASE WHEN $9 = ''lead_number'' AND $10 = ''asc''  THEN lf."leadNumber" END ASC NULLS LAST,
        lf.id DESC
      LIMIT $11 OFFSET $12', v_extra_where
    ) USING v_is_privileged, v_nutshell_id, v_search_lower, v_search_num,
            p_campaign, p_source, v_all_user_ids, p_status_id,
            p_sort_field, p_sort_dir, p_limit, p_offset;
  ELSE
    RETURN QUERY
    SELECT
      lf.id, lf.created_at,
      lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
      lf.faturamento::text, lf.source_tag::text AS source, src.nome::text AS source_name,
      lf.campaign::text, lf."leadNumber" AS lead_number, lf.nutshell_lead_id,
      lf.status_id, ls.status::text AS status_name,
      lf.sdr_id, u_sdr.nome::text AS sdr_name,
      lf.closer_id, lf.possui100k,
      lf.step_submitted::int,
      count(*) OVER()::bigint AS total_count
    FROM analytics.leads_formulario lf
    LEFT JOIN analytics.lead_status ls ON ls.id = lf.status_id
    LEFT JOIN analytics.sources src ON src.tag = lf.source_tag
    LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
    WHERE
      (v_is_privileged OR lf.sdr_id = v_nutshell_id OR lf.assignee_id = v_nutshell_id)
      AND (
        v_search_lower IS NULL
        OR lower(lf.nome) LIKE '%' || v_search_lower || '%'
        OR lower(lf.email) LIKE '%' || v_search_lower || '%'
        OR lower(lf.telefone) LIKE '%' || v_search_lower || '%'
        OR lower(lf.empresa) LIKE '%' || v_search_lower || '%'
        OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)
      )
      AND (p_campaign IS NULL OR lf.campaign = p_campaign)
      AND (p_source IS NULL OR lf.source_tag = p_source)
      AND (v_all_user_ids IS NULL OR lf.sdr_id = ANY(v_all_user_ids))
      AND (p_status_id IS NULL OR lf.status_id = p_status_id)
    ORDER BY
      CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'desc' THEN lf.created_at END DESC NULLS LAST,
      CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'asc'  THEN lf.created_at END ASC NULLS LAST,
      CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'asc'  THEN lf.nome END ASC NULLS LAST,
      CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'desc' THEN lf.nome END DESC NULLS LAST,
      CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'desc' THEN lf."leadNumber" END DESC NULLS LAST,
      CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'asc'  THEN lf."leadNumber" END ASC NULLS LAST,
      lf.id DESC
    LIMIT p_limit OFFSET p_offset;
  END IF;
END;
$$;

-- 7. Drop old kanban overloads
DROP FUNCTION IF EXISTS public.get_leads_kanban(bigint, bigint, boolean, int, int, text, text, text, bigint[], bigint[]);

-- 8. Recreate get_leads_kanban with p_filters
CREATE OR REPLACE FUNCTION public.get_leads_kanban(
  p_usuario_id bigint,
  p_status_id bigint DEFAULT NULL,
  p_is_null_status boolean DEFAULT false,
  p_limit int DEFAULT 10,
  p_offset int DEFAULT 0,
  p_search text DEFAULT NULL,
  p_campaign text DEFAULT NULL,
  p_source text DEFAULT NULL,
  p_sdr_ids bigint[] DEFAULT NULL,
  p_time_ids bigint[] DEFAULT NULL,
  p_filters jsonb DEFAULT NULL
)
RETURNS TABLE(
  id bigint, created_at timestamptz, nome text, email text, telefone text,
  empresa text, faturamento text, source text, campaign text,
  lead_number bigint, nutshell_lead_id bigint, status_id bigint,
  sdr_id bigint, sdr_name text, possui100k boolean, step_submitted int, total_count bigint
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id      bigint;
  v_nutshell_id  bigint;
  v_is_privileged boolean;
  v_search_lower text;
  v_search_num   bigint;
  v_all_user_ids bigint[];
  v_filter_rec   jsonb;
  v_filter_code  text;
  v_filter_op    text;
  v_filter_val   text;
  v_extra_where  text := '';
BEGIN
  SELECT u.role_id, u.nutshell_id INTO v_role_id, v_nutshell_id
  FROM analytics.usuarios u WHERE u.id = p_usuario_id;

  v_is_privileged := v_role_id IN (3, 4, 5);

  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_search_lower := lower(trim(p_search));
    BEGIN v_search_num := v_search_lower::bigint; EXCEPTION WHEN OTHERS THEN v_search_num := NULL; END;
  END IF;

  IF p_sdr_ids IS NOT NULL OR p_time_ids IS NOT NULL THEN
    SELECT array_agg(DISTINCT uid) INTO v_all_user_ids
    FROM (
      SELECT unnest(p_sdr_ids) AS uid
      UNION
      SELECT tm.usuario_id FROM analytics.time_membros tm WHERE p_time_ids IS NOT NULL AND tm.time_id = ANY(p_time_ids)
    ) sub
    WHERE uid IS NOT NULL;
  END IF;

  -- Dynamic filters
  IF p_filters IS NOT NULL AND jsonb_array_length(p_filters) > 0 THEN
    FOR v_filter_rec IN SELECT * FROM jsonb_array_elements(p_filters) LOOP
      v_filter_code := v_filter_rec->>'code';
      v_filter_op := v_filter_rec->>'operador';
      v_filter_val := v_filter_rec->>'valor';
      CASE v_filter_code
        WHEN 'faturamento' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.faturamento IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.faturamento IS NOT NULL';
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lf.faturamento = ' || quote_literal(v_filter_val);
          ELSIF v_filter_op = '!=' THEN v_extra_where := v_extra_where || ' AND lf.faturamento != ' || quote_literal(v_filter_val);
          END IF;
        WHEN 'empresa' THEN
          IF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.empresa IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.empresa IS NOT NULL';
          ELSIF v_filter_op = 'like' THEN v_extra_where := v_extra_where || ' AND lower(lf.empresa) LIKE ' || quote_literal('%' || lower(v_filter_val) || '%');
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lower(lf.empresa) = ' || quote_literal(lower(v_filter_val));
          END IF;
        WHEN 'nome' THEN
          IF v_filter_op = 'like' THEN v_extra_where := v_extra_where || ' AND lower(lf.nome) LIKE ' || quote_literal('%' || lower(v_filter_val) || '%');
          ELSIF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lower(lf.nome) = ' || quote_literal(lower(v_filter_val));
          ELSIF v_filter_op = 'is null' THEN v_extra_where := v_extra_where || ' AND lf.nome IS NULL';
          ELSIF v_filter_op = 'is not null' THEN v_extra_where := v_extra_where || ' AND lf.nome IS NOT NULL';
          END IF;
        WHEN 'created_at' THEN
          IF v_filter_op = '>=' THEN v_extra_where := v_extra_where || ' AND lf.created_at >= ' || quote_literal(v_filter_val) || '::timestamptz';
          ELSIF v_filter_op = '<=' THEN v_extra_where := v_extra_where || ' AND lf.created_at <= ' || quote_literal(v_filter_val) || '::timestamptz';
          END IF;
        WHEN 'possui100k' THEN
          IF v_filter_op = '=' THEN v_extra_where := v_extra_where || ' AND lf.possui100k = ' || v_filter_val;
          END IF;
        ELSE NULL;
      END CASE;
    END LOOP;
  END IF;

  IF v_extra_where <> '' THEN
    RETURN QUERY EXECUTE format(
      'SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
        lf.faturamento::text, lf.source_tag::text, lf.campaign::text, lf."leadNumber",
        lf.nutshell_lead_id, lf.status_id,
        lf.sdr_id, u_sdr.nome::text, lf.possui100k, lf.step_submitted::int,
        count(*) OVER()::bigint
      FROM analytics.leads_formulario lf
      LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
      WHERE ($1 OR lf.sdr_id = $2 OR lf.assignee_id = $2)
        AND ($3 OR lf.status_id = $4)
        AND ($5 IS NULL OR lower(lf.nome) LIKE ''%%'' || $5 || ''%%'' OR lower(lf.email) LIKE ''%%'' || $5 || ''%%'' OR lower(lf.telefone) LIKE ''%%'' || $5 || ''%%'' OR ($6 IS NOT NULL AND lf."leadNumber" = $6))
        AND ($7 IS NULL OR lf.campaign = $7)
        AND ($8 IS NULL OR lf.source_tag = $8)
        AND ($9::bigint[] IS NULL OR lf.sdr_id = ANY($9)) %s
      ORDER BY lf.created_at DESC
      LIMIT $10 OFFSET $11', v_extra_where
    ) USING v_is_privileged, v_nutshell_id,
            p_is_null_status, p_status_id,
            v_search_lower, v_search_num,
            p_campaign, p_source, v_all_user_ids,
            p_limit, p_offset;
  ELSE
    RETURN QUERY
    SELECT
      lf.id, lf.created_at,
      lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
      lf.faturamento::text, lf.source_tag::text AS source, lf.campaign::text,
      lf."leadNumber" AS lead_number, lf.nutshell_lead_id, lf.status_id,
      lf.sdr_id, u_sdr.nome::text AS sdr_name, lf.possui100k,
      lf.step_submitted::int,
      count(*) OVER()::bigint AS total_count
    FROM analytics.leads_formulario lf
    LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
    WHERE
      (v_is_privileged OR lf.sdr_id = v_nutshell_id OR lf.assignee_id = v_nutshell_id)
      AND (
        (p_is_null_status AND lf.status_id IS NULL)
        OR (NOT p_is_null_status AND (p_status_id IS NULL OR lf.status_id = p_status_id))
      )
      AND (
        v_search_lower IS NULL
        OR lower(lf.nome) LIKE '%' || v_search_lower || '%'
        OR lower(lf.email) LIKE '%' || v_search_lower || '%'
        OR lower(lf.telefone) LIKE '%' || v_search_lower || '%'
        OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)
      )
      AND (p_campaign IS NULL OR lf.campaign = p_campaign)
      AND (p_source IS NULL OR lf.source_tag = p_source)
      AND (v_all_user_ids IS NULL OR lf.sdr_id = ANY(v_all_user_ids))
    ORDER BY lf.created_at DESC
    LIMIT p_limit OFFSET p_offset;
  END IF;
END;
$$;
