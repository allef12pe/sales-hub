
-- 1. Insert missing permissions
INSERT INTO analytics.permissoes (permissao, descricao) VALUES
  ('lead.ver', 'Ver leads'),
  ('agenda.ver', 'Ver agenda de quem está marcando'),
  ('reuniao.ver', 'Ver reuniões')
ON CONFLICT DO NOTHING;

-- 2. Add bant columns to reuniao_novo
ALTER TABLE analytics.reuniao_novo
  ADD COLUMN IF NOT EXISTS bant jsonb DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS bant_status text DEFAULT NULL;

-- 3. RPC: get_user_permissions
CREATE OR REPLACE FUNCTION public.get_user_permissions(p_usuario_id bigint)
RETURNS TABLE(
  permissao text,
  segmento_id bigint,
  escopo text,
  relacao_tipo text,
  usuario_alvo_id bigint,
  time_id bigint,
  role_id bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    up.permissao::text,
    up.segmento_id,
    up.escopo::text,
    up.relacao_tipo::text,
    up.usuario_alvo_id,
    up.time_id,
    up.role_id
  FROM analytics.usuarios_permissoes up
  WHERE up.usuario_id = p_usuario_id;
$$;

-- 4. RPC: get_reunioes_list
CREATE OR REPLACE FUNCTION public.get_reunioes_list(
  p_usuario_id bigint,
  p_start_date text,
  p_end_date text,
  p_status text DEFAULT NULL,
  p_closer_id bigint DEFAULT NULL
)
RETURNS TABLE(
  id bigint,
  lead_id bigint,
  closer_id bigint,
  sdr_id bigint,
  creator_id bigint,
  data_inicial_agendada timestamptz,
  data_final_agendada timestamptz,
  data_realizada timestamptz,
  status text,
  resultado text,
  observacoes text,
  link_reuniao text,
  link_gravacao text,
  link_transcricao text,
  lead_number bigint,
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
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    r.id, r.lead_id, r.closer_id, r.sdr_id, r.creator_id,
    r.data_inicial_agendada, r.data_final_agendada, r.data_realizada,
    r.status, r.resultado, r.observacoes,
    r.link_reuniao, r.link_gravacao, r.link_transcricao,
    r.lead_number, r.created_at, r.updated_at,
    lf.nome::text AS lead_nome,
    lf.email::text AS lead_email,
    lf.telefone::text AS lead_telefone,
    lf.empresa::text AS lead_empresa,
    lf.faturamento::text AS lead_faturamento,
    uc.nome::text AS closer_nome,
    us.nome::text AS sdr_nome,
    ucr.nome::text AS creator_nome
  FROM analytics.reuniao_novo r
  LEFT JOIN analytics.leads_formulario lf ON lf.nutshell_lead_id = r.lead_id
  LEFT JOIN analytics.usuarios uc ON uc.id = r.closer_id
  LEFT JOIN analytics.usuarios us ON us.id = r.sdr_id
  LEFT JOIN analytics.usuarios ucr ON ucr.id = r.creator_id
  WHERE r.deletado = false
    AND r.data_inicial_agendada >= (p_start_date || 'T00:00:00-03:00')::timestamptz
    AND r.data_inicial_agendada <= (p_end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_status IS NULL OR r.status = p_status)
    AND (p_closer_id IS NULL OR r.closer_id = p_closer_id)
  ORDER BY r.data_inicial_agendada DESC;
$$;

-- 5. RPC: get_leads_list
CREATE OR REPLACE FUNCTION public.get_leads_list(
  p_usuario_id bigint,
  p_start_date text,
  p_end_date text,
  p_status_id bigint DEFAULT NULL,
  p_campaign text DEFAULT NULL
)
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
  nutshell_lead_id bigint,
  status_id bigint,
  sdr_id integer,
  sdr_name text,
  closer_id bigint,
  possui100k boolean,
  step_submitted smallint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    lf.id, lf.created_at,
    lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
    lf.faturamento::text, lf.source::text, lf.campaign::text,
    lf."leadNumber" AS lead_number,
    lf.nutshell_lead_id,
    lf.status_id,
    lf.sdr_id,
    lf.sdr_name::text,
    lf.closer_id,
    lf.possui100k,
    lf.step_submitted
  FROM analytics.leads_formulario lf
  WHERE (lf.deletado IS NULL OR lf.deletado = false)
    AND lf.created_at >= (p_start_date || 'T00:00:00-03:00')::timestamptz
    AND lf.created_at <= (p_end_date || 'T23:59:59-03:00')::timestamptz
    AND (p_status_id IS NULL OR lf.status_id = p_status_id)
    AND (p_campaign IS NULL OR lf.campaign = p_campaign)
  ORDER BY lf.created_at DESC
  LIMIT 200;
$$;

-- 6. RPC: upsert_usuario_permissao
CREATE OR REPLACE FUNCTION public.upsert_usuario_permissao(
  p_usuario_id bigint,
  p_permissao text,
  p_escopo text DEFAULT 'proprio',
  p_relacao_tipo text DEFAULT 'none',
  p_usuario_alvo_id bigint DEFAULT NULL,
  p_time_id bigint DEFAULT NULL,
  p_role_id bigint DEFAULT NULL,
  p_segmento_id bigint DEFAULT NULL
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  INSERT INTO analytics.usuarios_permissoes (usuario_id, permissao, escopo, relacao_tipo, usuario_alvo_id, time_id, role_id, segmento_id)
  VALUES (p_usuario_id, p_permissao, p_escopo::analytics.permissao_escopo, p_relacao_tipo::analytics.permissao_relacao, p_usuario_alvo_id, p_time_id, p_role_id, p_segmento_id);
$$;

-- 7. RPC: delete_usuario_permissao
CREATE OR REPLACE FUNCTION public.delete_usuario_permissao(p_id bigint)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  DELETE FROM analytics.usuarios_permissoes WHERE id = p_id;
$$;

-- 8. RPC: get_segmentos_list
CREATE OR REPLACE FUNCTION public.get_segmentos_list()
RETURNS TABLE(
  id bigint,
  nome text,
  descricao text,
  entidade_tipo text,
  ativo boolean
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT s.id, s.nome::text, s.descricao::text, s.entidade_tipo::text, s.ativo
  FROM analytics.segmentos s
  WHERE s.ativo = true
  ORDER BY s.nome;
$$;

-- 9. RPC: get_times_list
CREATE OR REPLACE FUNCTION public.get_times_list()
RETURNS TABLE(
  id bigint,
  nome text,
  nutshell_id bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT t.id, t.nome::text, t.nutshell_id
  FROM analytics.time t
  ORDER BY t.nome;
$$;

-- 10. RPC: get_roles_list
CREATE OR REPLACE FUNCTION public.get_roles_list()
RETURNS TABLE(
  id bigint,
  nome text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT r.id, r.nome::text
  FROM analytics.roles r
  ORDER BY r.nome;
$$;

-- 11. RPC: get_all_usuarios
CREATE OR REPLACE FUNCTION public.get_all_usuarios()
RETURNS TABLE(
  id bigint,
  nome text,
  email text,
  foto_url text,
  role_id bigint,
  role_nome text,
  ativo boolean
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT u.id, u.nome::text, u.email::text, u.foto_url::text, u.role_id,
         COALESCE(r.nome, '')::text AS role_nome, u.ativo
  FROM analytics.usuarios u
  LEFT JOIN analytics.roles r ON r.id = u.role_id
  WHERE u.deletado = false
  ORDER BY u.nome;
$$;
