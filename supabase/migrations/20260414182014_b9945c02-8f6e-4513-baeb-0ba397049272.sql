
DROP FUNCTION IF EXISTS public.get_lead_detail(bigint);
DROP FUNCTION IF EXISTS public.get_lead_detail_by_number(bigint);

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
      l."leadNumber"   AS lead_number,
      l."possui100k"   AS possui100k,
      l.nutshell_lead_id,
      l.status_id,
      s.status         AS status_nome,
      l.assignee_id,
      ua.nome          AS assignee_nome,
      l.sdr_id,
      us.nome          AS sdr_nome,
      l.closer_id,
      uc.nome          AS closer_nome,
      l.creator_id,
      ucr.nome         AS creator_nome,
      l.source_tag,
      COALESCE((SELECT json_agg(json_build_object('tag', t.tag))
                FROM analytics.lead_tags t WHERE t.lead_id = l.id), '[]'::json) AS tags,
      COALESCE((SELECT json_agg(json_build_object(
                  'produto_id', li.produto_id,
                  'produto_nome', p.nome,
                  'valor_base', li.valor_base,
                  'etapa', li.etapa,
                  'created_at', li.created_at))
                FROM analytics.lead_interesses li
                LEFT JOIN analytics.produto p ON p.id = li.produto_id
                WHERE li.lead_id = l.id), '[]'::json) AS interesses,
      l.etapa_id,
      e.nome           AS etapa_nome
    FROM analytics.leads_formulario l
    LEFT JOIN analytics.lead_status s  ON s.id = l.status_id
    LEFT JOIN analytics.lead_etapas e  ON e.id = l.etapa_id
    LEFT JOIN analytics.usuario ua     ON ua.id = l.assignee_id
    LEFT JOIN analytics.usuario us     ON us.id = l.sdr_id
    LEFT JOIN analytics.usuario uc     ON uc.id = l.closer_id
    LEFT JOIN analytics.usuario ucr    ON ucr.id = l.creator_id
    WHERE l.id = p_lead_id;
END;
$$;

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
      l."leadNumber"   AS lead_number,
      l."possui100k"   AS possui100k,
      l.nutshell_lead_id,
      l.status_id,
      s.status         AS status_nome,
      l.assignee_id,
      ua.nome          AS assignee_nome,
      l.sdr_id,
      us.nome          AS sdr_nome,
      l.closer_id,
      uc.nome          AS closer_nome,
      l.creator_id,
      ucr.nome         AS creator_nome,
      l.source_tag,
      COALESCE((SELECT json_agg(json_build_object('tag', t.tag))
                FROM analytics.lead_tags t WHERE t.lead_id = l.id), '[]'::json) AS tags,
      COALESCE((SELECT json_agg(json_build_object(
                  'produto_id', li.produto_id,
                  'produto_nome', p.nome,
                  'valor_base', li.valor_base,
                  'etapa', li.etapa,
                  'created_at', li.created_at))
                FROM analytics.lead_interesses li
                LEFT JOIN analytics.produto p ON p.id = li.produto_id
                WHERE li.lead_id = l.id), '[]'::json) AS interesses,
      l.etapa_id,
      e.nome           AS etapa_nome
    FROM analytics.leads_formulario l
    LEFT JOIN analytics.lead_status s  ON s.id = l.status_id
    LEFT JOIN analytics.lead_etapas e  ON e.id = l.etapa_id
    LEFT JOIN analytics.usuario ua     ON ua.id = l.assignee_id
    LEFT JOIN analytics.usuario us     ON us.id = l.sdr_id
    LEFT JOIN analytics.usuario uc     ON uc.id = l.closer_id
    LEFT JOIN analytics.usuario ucr    ON ucr.id = l.creator_id
    WHERE l."leadNumber" = p_lead_number;
END;
$$;
