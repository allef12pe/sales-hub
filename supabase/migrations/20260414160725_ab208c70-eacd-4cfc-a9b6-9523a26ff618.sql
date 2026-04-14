
-- 1) Drop both overloaded versions of get_lead_detail
DROP FUNCTION IF EXISTS public.get_lead_detail(bigint);
DROP FUNCTION IF EXISTS public.get_lead_detail(integer);

-- 2) Recreate the single canonical get_lead_detail(integer)
CREATE OR REPLACE FUNCTION public.get_lead_detail(p_lead_id integer)
RETURNS TABLE(
  id integer, created_at timestamptz, nome text, email text, telefone text,
  empresa text, faturamento text, source text, campaign text, lead_number integer,
  possui100k boolean, nutshell_lead_id integer, step_submitted integer,
  status_id integer, status_nome text, assignee_id integer, assignee_nome text,
  sdr_id integer, sdr_nome text, closer_id integer, closer_nome text,
  creator_id integer, creator_nome text, source_tag text,
  tags json, interesses json, etapa_id integer, etapa_nome text
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
  SELECT
    l.id, l.created_at, l.nome, l.email, l.telefone, l.empresa, l.faturamento,
    l.source, l.campaign, l."leadNumber" AS lead_number, l."possui100k",
    l.nutshell_lead_id, l.step_submitted, l.status_id,
    ls.status AS status_nome, l.assignee_id, ua.nome AS assignee_nome,
    l.sdr_id, us.nome AS sdr_nome, l.closer_id, uc.nome AS closer_nome,
    l.creator_id, ucr.nome AS creator_nome, l.source_tag,
    COALESCE(
      (SELECT json_agg(json_build_object('tag', lt.tag))
       FROM analytics.lead_tags lt WHERE lt.lead_id = l.id),
      '[]'::json
    ) AS tags,
    COALESCE(
      (SELECT json_agg(json_build_object(
        'produto_id', li.produto_id, 'produto_nome', p.nome,
        'valor_base', li.valor_base, 'etapa', le2.nome, 'created_at', li.created_at
      ))
       FROM analytics.lead_interesses li
       LEFT JOIN analytics.produtos p ON p.id = li.produto_id
       LEFT JOIN analytics.lead_etapas le2 ON le2.id = li.etapa_id
       WHERE li.lead_id = l.id),
      '[]'::json
    ) AS interesses,
    l.etapa_id, et.nome AS etapa_nome
  FROM analytics.leads_formulario l
  LEFT JOIN analytics.lead_statuses ls ON ls.id = l.status_id
  LEFT JOIN analytics.usuarios ua ON ua.id = l.assignee_id
  LEFT JOIN analytics.usuarios us ON us.id = l.sdr_id
  LEFT JOIN analytics.usuarios uc ON uc.id = l.closer_id
  LEFT JOIN analytics.usuarios ucr ON ucr.id = l.creator_id
  LEFT JOIN analytics.lead_etapas et ON et.id = l.etapa_id
  WHERE l.id = p_lead_id AND l.deletado IS NOT TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.get_lead_detail(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lead_detail(integer) TO authenticated, service_role;

-- 3) Create get_lead_detail_by_number(integer)
CREATE OR REPLACE FUNCTION public.get_lead_detail_by_number(p_lead_number integer)
RETURNS TABLE(
  id integer, created_at timestamptz, nome text, email text, telefone text,
  empresa text, faturamento text, source text, campaign text, lead_number integer,
  possui100k boolean, nutshell_lead_id integer, step_submitted integer,
  status_id integer, status_nome text, assignee_id integer, assignee_nome text,
  sdr_id integer, sdr_nome text, closer_id integer, closer_nome text,
  creator_id integer, creator_nome text, source_tag text,
  tags json, interesses json, etapa_id integer, etapa_nome text
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
  SELECT
    l.id, l.created_at, l.nome, l.email, l.telefone, l.empresa, l.faturamento,
    l.source, l.campaign, l."leadNumber" AS lead_number, l."possui100k",
    l.nutshell_lead_id, l.step_submitted, l.status_id,
    ls.status AS status_nome, l.assignee_id, ua.nome AS assignee_nome,
    l.sdr_id, us.nome AS sdr_nome, l.closer_id, uc.nome AS closer_nome,
    l.creator_id, ucr.nome AS creator_nome, l.source_tag,
    COALESCE(
      (SELECT json_agg(json_build_object('tag', lt.tag))
       FROM analytics.lead_tags lt WHERE lt.lead_id = l.id),
      '[]'::json
    ) AS tags,
    COALESCE(
      (SELECT json_agg(json_build_object(
        'produto_id', li.produto_id, 'produto_nome', p.nome,
        'valor_base', li.valor_base, 'etapa', le2.nome, 'created_at', li.created_at
      ))
       FROM analytics.lead_interesses li
       LEFT JOIN analytics.produtos p ON p.id = li.produto_id
       LEFT JOIN analytics.lead_etapas le2 ON le2.id = li.etapa_id
       WHERE li.lead_id = l.id),
      '[]'::json
    ) AS interesses,
    l.etapa_id, et.nome AS etapa_nome
  FROM analytics.leads_formulario l
  LEFT JOIN analytics.lead_statuses ls ON ls.id = l.status_id
  LEFT JOIN analytics.usuarios ua ON ua.id = l.assignee_id
  LEFT JOIN analytics.usuarios us ON us.id = l.sdr_id
  LEFT JOIN analytics.usuarios uc ON uc.id = l.closer_id
  LEFT JOIN analytics.usuarios ucr ON ucr.id = l.creator_id
  LEFT JOIN analytics.lead_etapas et ON et.id = l.etapa_id
  WHERE l."leadNumber" = p_lead_number AND l.deletado IS NOT TRUE
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_lead_detail_by_number(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lead_detail_by_number(integer) TO authenticated, service_role;
