
-- 1) RPC: get_lead_etapas_ordered
CREATE OR REPLACE FUNCTION public.get_lead_etapas_ordered()
RETURNS TABLE(id integer, nome text, ordem integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT e.id, e.nome, e.ordem
  FROM analytics.lead_etapas e
  ORDER BY e.ordem;
$$;
REVOKE ALL ON FUNCTION public.get_lead_etapas_ordered() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lead_etapas_ordered() TO authenticated, service_role;

-- 2) RPC: update_lead_etapa
CREATE OR REPLACE FUNCTION public.update_lead_etapa(p_lead_id integer, p_etapa_id integer)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_usuario_id integer;
BEGIN
  PERFORM auth_check_autenticacao();
  v_usuario_id := auth_get_usuario_id();
  UPDATE analytics.leads_formulario SET etapa_id = p_etapa_id WHERE id = p_lead_id;
END;
$$;
REVOKE ALL ON FUNCTION public.update_lead_etapa(integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_lead_etapa(integer, integer) TO authenticated, service_role;

-- 3) Alter get_lead_detail to include etapa_id and etapa_nome
CREATE OR REPLACE FUNCTION public.get_lead_detail(p_lead_id integer)
RETURNS TABLE(
  id integer,
  created_at timestamptz,
  nome text,
  email text,
  telefone text,
  empresa text,
  faturamento text,
  source text,
  campaign text,
  lead_number integer,
  possui100k boolean,
  nutshell_lead_id integer,
  step_submitted integer,
  status_id integer,
  status_nome text,
  assignee_id integer,
  assignee_nome text,
  sdr_id integer,
  sdr_nome text,
  closer_id integer,
  closer_nome text,
  creator_id integer,
  creator_nome text,
  source_tag text,
  tags json,
  interesses json,
  etapa_id integer,
  etapa_nome text
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_usuario_id integer;
BEGIN
  PERFORM auth_check_autenticacao();
  v_usuario_id := auth_get_usuario_id();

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
    l."leadNumber" AS lead_number,
    l."possui100k",
    l.nutshell_lead_id,
    l.step_submitted,
    l.status_id,
    ls.status AS status_nome,
    l.assignee_id,
    ua.nome AS assignee_nome,
    l.sdr_id,
    us.nome AS sdr_nome,
    l.closer_id,
    uc.nome AS closer_nome,
    l.creator_id,
    ucr.nome AS creator_nome,
    l.source_tag,
    COALESCE(
      (SELECT json_agg(json_build_object('tag', lt.tag))
       FROM analytics.lead_tags lt WHERE lt.lead_id = l.id),
      '[]'::json
    ) AS tags,
    COALESCE(
      (SELECT json_agg(json_build_object(
        'produto_id', li.produto_id,
        'produto_nome', p.nome,
        'valor_base', li.valor_base,
        'etapa', le2.nome,
        'created_at', li.created_at
      ))
       FROM analytics.lead_interesses li
       LEFT JOIN analytics.produtos p ON p.id = li.produto_id
       LEFT JOIN analytics.lead_etapas le2 ON le2.id = li.etapa_id
       WHERE li.lead_id = l.id),
      '[]'::json
    ) AS interesses,
    l.etapa_id,
    et.nome AS etapa_nome
  FROM analytics.leads_formulario l
  LEFT JOIN analytics.lead_statuses ls ON ls.id = l.status_id
  LEFT JOIN analytics.usuarios ua ON ua.id = l.assignee_id
  LEFT JOIN analytics.usuarios us ON us.id = l.sdr_id
  LEFT JOIN analytics.usuarios uc ON uc.id = l.closer_id
  LEFT JOIN analytics.usuarios ucr ON ucr.id = l.creator_id
  LEFT JOIN analytics.lead_etapas et ON et.id = l.etapa_id
  WHERE l.id = p_lead_id;
END;
$$;
