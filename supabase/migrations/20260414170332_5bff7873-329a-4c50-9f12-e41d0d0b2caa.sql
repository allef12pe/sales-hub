
-- Drop existing functions
DROP FUNCTION IF EXISTS public.get_lead_id_by_number(bigint);
DROP FUNCTION IF EXISTS public.get_lead_id_by_number(integer);
DROP FUNCTION IF EXISTS public.get_lead_detail(bigint);
DROP FUNCTION IF EXISTS public.get_lead_detail(integer);
DROP FUNCTION IF EXISTS public.get_lead_detail_by_number(bigint);
DROP FUNCTION IF EXISTS public.get_lead_detail_by_number(integer);

-- 1) get_lead_id_by_number
CREATE OR REPLACE FUNCTION public.get_lead_id_by_number(p_lead_number bigint)
RETURNS TABLE(id bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
    SELECT l.id
    FROM analytics.leads_formulario l
    WHERE l."leadNumber" = p_lead_number
      AND l.deletado IS NOT TRUE
    LIMIT 1;
END;
$$;

-- 2) get_lead_detail
CREATE OR REPLACE FUNCTION public.get_lead_detail(p_lead_id bigint)
RETURNS TABLE(
  id bigint,
  created_at timestamptz,
  nome text,
  email text,
  telefone text,
  empresa text,
  faturamento text,
  source text,
  campaign text,
  lead_number bigint,
  possui100k boolean,
  nutshell_lead_id bigint,
  step_submitted integer,
  status_id bigint,
  status_nome text,
  assignee_id bigint,
  assignee_nome text,
  sdr_id bigint,
  sdr_nome text,
  closer_id bigint,
  closer_nome text,
  creator_id bigint,
  creator_nome text,
  source_tag text,
  tags json,
  interesses json,
  etapa_id bigint,
  etapa_nome text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
    SELECT
      l.id,
      l.created_at,
      l.nome,
      l.email,
      l.telefone,
      l.empresa,
      l.faturamento,
      l.source,
      l.campaign,
      l."leadNumber"    AS lead_number,
      l.possui100k,
      l.nutshell_lead_id,
      l.step_submitted,
      l.status_id,
      ls.status         AS status_nome,
      l.assignee_id,
      ua.nome           AS assignee_nome,
      l.sdr_id,
      us.nome           AS sdr_nome,
      l.closer_id,
      uc.nome           AS closer_nome,
      l.creator_id,
      ucr.nome          AS creator_nome,
      l.source_tag,
      COALESCE(
        (SELECT json_agg(json_build_object('tag', t.tag))
         FROM analytics.lead_tags t
         WHERE t.lead_id = l.id),
        '[]'::json
      )                 AS tags,
      COALESCE(
        (SELECT json_agg(json_build_object(
           'produto_id',   li.produto_id,
           'produto_nome', p.nome,
           'valor_base',   p.valor_base,
           'etapa',        li.etapa,
           'created_at',   li.created_at
         ))
         FROM analytics.lead_interesses li
         LEFT JOIN analytics.produto p ON p.id = li.produto_id
         WHERE li.lead_id = l.id AND li.deletado IS NOT TRUE),
        '[]'::json
      )                 AS interesses,
      l.etapa_id,
      le.nome           AS etapa_nome
    FROM analytics.leads_formulario l
    LEFT JOIN analytics.lead_status   ls  ON ls.id = l.status_id
    LEFT JOIN analytics.usuarios      ua  ON ua.id = l.assignee_id
    LEFT JOIN analytics.usuarios      us  ON us.id = l.sdr_id
    LEFT JOIN analytics.usuarios      uc  ON uc.id = l.closer_id
    LEFT JOIN analytics.usuarios      ucr ON ucr.id = l.creator_id
    LEFT JOIN analytics.lead_etapas   le  ON le.id = l.etapa_id
    WHERE l.id = p_lead_id
      AND l.deletado IS NOT TRUE;
END;
$$;

-- 3) get_lead_detail_by_number
CREATE OR REPLACE FUNCTION public.get_lead_detail_by_number(p_lead_number bigint)
RETURNS TABLE(
  id bigint,
  created_at timestamptz,
  nome text,
  email text,
  telefone text,
  empresa text,
  faturamento text,
  source text,
  campaign text,
  lead_number bigint,
  possui100k boolean,
  nutshell_lead_id bigint,
  step_submitted integer,
  status_id bigint,
  status_nome text,
  assignee_id bigint,
  assignee_nome text,
  sdr_id bigint,
  sdr_nome text,
  closer_id bigint,
  closer_nome text,
  creator_id bigint,
  creator_nome text,
  source_tag text,
  tags json,
  interesses json,
  etapa_id bigint,
  etapa_nome text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
    SELECT
      l.id,
      l.created_at,
      l.nome,
      l.email,
      l.telefone,
      l.empresa,
      l.faturamento,
      l.source,
      l.campaign,
      l."leadNumber"    AS lead_number,
      l.possui100k,
      l.nutshell_lead_id,
      l.step_submitted,
      l.status_id,
      ls.status         AS status_nome,
      l.assignee_id,
      ua.nome           AS assignee_nome,
      l.sdr_id,
      us.nome           AS sdr_nome,
      l.closer_id,
      uc.nome           AS closer_nome,
      l.creator_id,
      ucr.nome          AS creator_nome,
      l.source_tag,
      COALESCE(
        (SELECT json_agg(json_build_object('tag', t.tag))
         FROM analytics.lead_tags t
         WHERE t.lead_id = l.id),
        '[]'::json
      )                 AS tags,
      COALESCE(
        (SELECT json_agg(json_build_object(
           'produto_id',   li.produto_id,
           'produto_nome', p.nome,
           'valor_base',   p.valor_base,
           'etapa',        li.etapa,
           'created_at',   li.created_at
         ))
         FROM analytics.lead_interesses li
         LEFT JOIN analytics.produto p ON p.id = li.produto_id
         WHERE li.lead_id = l.id AND li.deletado IS NOT TRUE),
        '[]'::json
      )                 AS interesses,
      l.etapa_id,
      le.nome           AS etapa_nome
    FROM analytics.leads_formulario l
    LEFT JOIN analytics.lead_status   ls  ON ls.id = l.status_id
    LEFT JOIN analytics.usuarios      ua  ON ua.id = l.assignee_id
    LEFT JOIN analytics.usuarios      us  ON us.id = l.sdr_id
    LEFT JOIN analytics.usuarios      uc  ON uc.id = l.closer_id
    LEFT JOIN analytics.usuarios      ucr ON ucr.id = l.creator_id
    LEFT JOIN analytics.lead_etapas   le  ON le.id = l.etapa_id
    WHERE l."leadNumber" = p_lead_number
      AND l.deletado IS NOT TRUE;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.get_lead_id_by_number(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_lead_detail(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_lead_detail_by_number(bigint) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_lead_id_by_number(bigint) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_lead_detail(bigint) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_lead_detail_by_number(bigint) FROM anon;
