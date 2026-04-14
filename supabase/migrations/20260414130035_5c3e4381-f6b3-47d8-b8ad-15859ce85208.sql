
-- RPC: get_lead_detail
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
  step_submitted smallint,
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
  interesses json
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_usuario_id bigint;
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
    l.possui100k,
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
      (SELECT json_agg(json_build_object('tag', t.tag))
       FROM analytics.lead_tags t WHERE t.lead_id = l.id),
      '[]'::json
    ) AS tags,
    COALESCE(
      (SELECT json_agg(json_build_object(
        'produto_id', li.produto_id,
        'produto_nome', p.nome,
        'valor_base', p.valor_base,
        'etapa', li.etapa,
        'created_at', li.created_at
      ) ORDER BY li.created_at DESC)
       FROM analytics.lead_interesses li
       LEFT JOIN analytics.produto p ON p.id = li.produto_id
       WHERE li.lead_id = l.id AND li.deletado IS NOT TRUE),
      '[]'::json
    ) AS interesses
  FROM analytics.leads_formulario l
  LEFT JOIN analytics.lead_status ls ON ls.id = l.status_id
  LEFT JOIN analytics.usuarios ua ON ua.id = l.assignee_id
  LEFT JOIN analytics.usuarios us ON us.id = l.sdr_id
  LEFT JOIN analytics.usuarios uc ON uc.id = l.closer_id
  LEFT JOIN analytics.usuarios ucr ON ucr.id = l.creator_id
  WHERE l.id = p_lead_id
    AND l.deletado IS NOT TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.get_lead_detail(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lead_detail(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_lead_detail(bigint) TO service_role;


-- RPC: get_reunioes_by_lead
CREATE OR REPLACE FUNCTION public.get_reunioes_by_lead(p_lead_id bigint)
RETURNS TABLE(
  id bigint,
  lead_id bigint,
  closer_id bigint,
  sdr_id bigint,
  creator_id bigint,
  data_inicial_agendada timestamptz,
  data_final_agendada timestamptz,
  data_realizada timestamptz,
  status_id bigint,
  status_label text,
  tipo_id bigint,
  tipo_nome text,
  resultado text,
  observacoes text,
  link_reuniao text,
  link_gravacao text,
  link_transcricao text,
  lead_number bigint,
  duracao numeric,
  bant jsonb,
  bant_status text,
  created_at timestamptz,
  updated_at timestamptz,
  lead_nome text,
  lead_email text,
  lead_telefone text,
  lead_empresa text,
  lead_faturamento text,
  closer_nome text,
  sdr_nome text,
  creator_nome text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();

  RETURN QUERY
  SELECT
    r.id,
    r.lead_id,
    r.closer_id,
    r.sdr_id,
    r.creator_id,
    r.data_inicial_agendada,
    r.data_final_agendada,
    r.data_realizada,
    r.status_id,
    COALESCE(rs.label, '—') AS status_label,
    r.tipo_id,
    COALESCE(rt.nome, '—') AS tipo_nome,
    r.resultado,
    r.observacoes,
    r.link_reuniao,
    r.link_gravacao,
    r.link_transcricao,
    r.lead_number,
    r.duracao,
    r.bant,
    r.bant_status,
    r.created_at,
    r.updated_at,
    lf.nome AS lead_nome,
    lf.email AS lead_email,
    lf.telefone AS lead_telefone,
    lf.empresa AS lead_empresa,
    lf.faturamento AS lead_faturamento,
    uc.nome AS closer_nome,
    us.nome AS sdr_nome,
    ucr.nome AS creator_nome
  FROM analytics.reuniao_novo r
  LEFT JOIN analytics.leads_formulario lf ON lf.id = r.lead_id
  LEFT JOIN analytics.reuniao_status rs ON rs.id = r.status_id
  LEFT JOIN analytics.reuniao_tipo rt ON rt.id = r.tipo_id
  LEFT JOIN analytics.usuarios uc ON uc.id = r.closer_id
  LEFT JOIN analytics.usuarios us ON us.id = r.sdr_id
  LEFT JOIN analytics.usuarios ucr ON ucr.id = r.creator_id
  WHERE r.lead_id = p_lead_id
    AND r.deletado IS NOT TRUE
  ORDER BY r.data_inicial_agendada DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_reunioes_by_lead(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_reunioes_by_lead(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_reunioes_by_lead(bigint) TO service_role;
