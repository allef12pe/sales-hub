
-- DROP functions with changed return types
DROP FUNCTION IF EXISTS public.get_reunioes_kanban(bigint,bigint,boolean,integer,integer,text,jsonb,bigint);
DROP FUNCTION IF EXISTS public.reorder_lead_statuses(bigint[]);
DROP FUNCTION IF EXISTS public.reorder_reuniao_statuses(bigint[]);
DROP FUNCTION IF EXISTS public.get_lead_statuses();
DROP FUNCTION IF EXISTS public.get_reuniao_statuses();

-- ============================================================
-- PART 1: SOFT DELETE CONVERSIONS
-- ============================================================

CREATE OR REPLACE FUNCTION public.cancel_sdr_reuniao(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('reuniao.cancelar', v_uid);
  UPDATE analytics.reuniao_novo SET status_id = 3, updated_at = now() WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_closer_won(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('admin.*', v_uid);
  UPDATE analytics.wons SET deletado = true WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_sdr_reuniao(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('reuniao.cancelar', v_uid);
  UPDATE analytics.reuniao SET deletado = true WHERE id = p_id;
END;
$$;

-- ============================================================
-- PART 2: AUTH CHECKS ON ADMIN/MUTATION RPCs
-- ============================================================

CREATE OR REPLACE FUNCTION public.upsert_lead_status(p_id bigint DEFAULT NULL, p_status text DEFAULT '', p_ordem smallint DEFAULT 0)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  IF p_id IS NOT NULL AND p_id > 0 THEN UPDATE analytics.lead_status SET status=p_status, ordem=p_ordem WHERE id=p_id;
  ELSE INSERT INTO analytics.lead_status(status, ordem) VALUES (p_status, p_ordem); END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_lead_status(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  DELETE FROM analytics.lead_status WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.reorder_lead_statuses(p_ids bigint[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint; i int;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  FOR i IN 1..array_length(p_ids, 1) LOOP UPDATE analytics.lead_status SET ordem = i WHERE id = p_ids[i]; END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_reuniao_status(p_id bigint DEFAULT NULL, p_label text DEFAULT '', p_ordem smallint DEFAULT 0)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  IF p_id IS NOT NULL AND p_id > 0 THEN UPDATE analytics.reuniao_status SET label=p_label, ordem=p_ordem WHERE id=p_id;
  ELSE INSERT INTO analytics.reuniao_status(label, ordem) VALUES (p_label, p_ordem); END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_reuniao_status(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  DELETE FROM analytics.reuniao_status WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.reorder_reuniao_statuses(p_ids bigint[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint; i int;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  FOR i IN 1..array_length(p_ids, 1) LOOP UPDATE analytics.reuniao_status SET ordem = i WHERE id = p_ids[i]; END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_segmento(p_id bigint DEFAULT NULL, p_nome text DEFAULT '', p_descricao text DEFAULT '', p_entidade_tipo text DEFAULT 'lead', p_ativo boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  IF p_id IS NOT NULL AND p_id > 0 THEN UPDATE analytics.segmentos SET nome=p_nome, descricao=p_descricao, entidade_tipo=p_entidade_tipo, ativo=p_ativo, updated_at=now() WHERE id=p_id;
  ELSE INSERT INTO analytics.segmentos(nome, descricao, entidade_tipo, ativo) VALUES (p_nome, p_descricao, p_entidade_tipo, p_ativo); END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_segmento(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  DELETE FROM analytics.segmentos WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_time(p_id bigint DEFAULT NULL, p_nome text DEFAULT '', p_nutshell_id bigint DEFAULT NULL)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint; v_id bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  IF p_id IS NOT NULL AND p_id > 0 THEN UPDATE analytics.time SET nome=p_nome, nutshell_id=p_nutshell_id, updated_at=now() WHERE id=p_id; v_id := p_id;
  ELSE INSERT INTO analytics.time(nome, nutshell_id) VALUES (p_nome, p_nutshell_id) RETURNING id INTO v_id; END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_time(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  DELETE FROM analytics.time_membros WHERE time_id = p_id;
  DELETE FROM analytics.time WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_time_membros(p_time_id bigint, p_usuario_ids bigint[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  DELETE FROM analytics.time_membros WHERE time_id = p_time_id;
  INSERT INTO analytics.time_membros(time_id, usuario_id) SELECT p_time_id, unnest(p_usuario_ids);
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_usuario(p_id bigint DEFAULT NULL, p_nome text DEFAULT '', p_email text DEFAULT '', p_role_id bigint DEFAULT NULL, p_ativo boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  IF p_id IS NOT NULL AND p_id > 0 THEN UPDATE analytics.usuarios SET nome=p_nome, email=p_email, role_id=p_role_id, ativo=p_ativo WHERE id=p_id;
  ELSE INSERT INTO analytics.usuarios(nome, email, role_id, ativo, deletado) VALUES (p_nome, p_email, p_role_id, p_ativo, false); END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_usuario(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  UPDATE analytics.usuarios SET deletado = true, ativo = false WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_usuario_permissao(p_usuario_id bigint, p_permissao text, p_escopo text DEFAULT 'proprio', p_relacao_tipo text DEFAULT 'none', p_usuario_alvo_id bigint DEFAULT NULL, p_time_id bigint DEFAULT NULL, p_role_id bigint DEFAULT NULL, p_segmento_id bigint DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  INSERT INTO analytics.usuarios_permissoes (usuario_id, permissao, escopo, relacao_tipo, usuario_alvo_id, time_id, role_id, segmento_id)
  VALUES (p_usuario_id, p_permissao, p_escopo::analytics.permissao_escopo, p_relacao_tipo::analytics.permissao_relacao, p_usuario_alvo_id, p_time_id, p_role_id, p_segmento_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_usuario_permissao(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('admin.*', v_uid);
  DELETE FROM analytics.usuarios_permissoes WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_lead_status_id(p_lead_id bigint, p_status_id bigint DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('lead.editar', v_uid);
  UPDATE analytics.leads_formulario SET status_id = p_status_id WHERE id = p_lead_id;
END;
$$;

-- ============================================================
-- PART 3: AUTH CHECKS ON READ RPCs
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_leads_kanban(p_usuario_id bigint, p_status_id bigint DEFAULT NULL, p_is_null_status boolean DEFAULT false, p_limit integer DEFAULT 10, p_offset integer DEFAULT 0, p_search text DEFAULT NULL, p_filters jsonb DEFAULT NULL, p_segmento_id bigint DEFAULT NULL)
RETURNS TABLE(id bigint, created_at timestamptz, nome text, email text, telefone text, empresa text, faturamento text, source text, campaign text, lead_number bigint, nutshell_lead_id bigint, status_id bigint, sdr_id bigint, sdr_name text, possui100k boolean, step_submitted int, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_role_id bigint; v_nutshell_id bigint; v_is_privileged boolean;
  v_search_lower text; v_search_num bigint; v_extra_where text; v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('lead.ver', v_uid);
  SELECT u.role_id, u.nutshell_id INTO v_role_id, v_nutshell_id FROM analytics.usuarios u WHERE u.id = p_usuario_id;
  v_is_privileged := v_role_id IN (3, 4, 5);
  IF p_search IS NOT NULL AND p_search <> '' THEN v_search_lower := lower(trim(p_search)); BEGIN v_search_num := v_search_lower::bigint; EXCEPTION WHEN OTHERS THEN v_search_num := NULL; END; END IF;
  v_extra_where := build_dynamic_where(p_filters, p_segmento_id, 'lead');
  IF v_extra_where <> '' THEN
    RETURN QUERY EXECUTE format(
      'SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text, lf.faturamento::text, lf.source_tag::text, lf.campaign::text, lf."leadNumber", lf.nutshell_lead_id, lf.status_id, lf.sdr_id, u_sdr.nome::text, lf.possui100k, lf.step_submitted::int, count(*) OVER()::bigint FROM analytics.leads_formulario lf LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id WHERE (lf.deletado IS NOT TRUE) AND ($1 OR lf.sdr_id = $2 OR lf.assignee_id = $2) AND (($3 AND lf.status_id IS NULL) OR (NOT $3 AND ($4 IS NULL OR lf.status_id = $4))) AND ($5 IS NULL OR lower(lf.nome) LIKE ''%%'' || $5 || ''%%'' OR lower(lf.email) LIKE ''%%'' || $5 || ''%%'' OR lower(lf.telefone) LIKE ''%%'' || $5 || ''%%'' OR ($6 IS NOT NULL AND lf."leadNumber" = $6)) %s ORDER BY lf.created_at DESC LIMIT $7 OFFSET $8', v_extra_where
    ) USING v_is_privileged, v_nutshell_id, p_is_null_status, p_status_id, v_search_lower, v_search_num, p_limit, p_offset;
  ELSE
    RETURN QUERY SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text, lf.faturamento::text, lf.source_tag::text AS source, lf.campaign::text, lf."leadNumber" AS lead_number, lf.nutshell_lead_id, lf.status_id, lf.sdr_id, u_sdr.nome::text AS sdr_name, lf.possui100k, lf.step_submitted::int, count(*) OVER()::bigint AS total_count FROM analytics.leads_formulario lf LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id WHERE (lf.deletado IS NOT TRUE) AND (v_is_privileged OR lf.sdr_id = v_nutshell_id OR lf.assignee_id = v_nutshell_id) AND ((p_is_null_status AND lf.status_id IS NULL) OR (NOT p_is_null_status AND (p_status_id IS NULL OR lf.status_id = p_status_id))) AND (v_search_lower IS NULL OR lower(lf.nome) LIKE '%' || v_search_lower || '%' OR lower(lf.email) LIKE '%' || v_search_lower || '%' OR lower(lf.telefone) LIKE '%' || v_search_lower || '%' OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)) ORDER BY lf.created_at DESC LIMIT p_limit OFFSET p_offset;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_leads_paginated(p_usuario_id bigint, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0, p_search text DEFAULT NULL, p_sort_field text DEFAULT 'created_at', p_sort_dir text DEFAULT 'desc', p_filters jsonb DEFAULT NULL, p_segmento_id bigint DEFAULT NULL)
RETURNS TABLE(id bigint, created_at timestamptz, nome text, email text, telefone text, empresa text, faturamento text, source text, source_name text, campaign text, lead_number bigint, nutshell_lead_id bigint, status_id bigint, status_name text, sdr_id bigint, sdr_name text, closer_id bigint, possui100k boolean, step_submitted int, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_role_id bigint; v_nutshell_id bigint; v_is_privileged boolean;
  v_search_lower text; v_search_num bigint; v_extra_where text; v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('lead.ver', v_uid);
  SELECT u.role_id, u.nutshell_id INTO v_role_id, v_nutshell_id FROM analytics.usuarios u WHERE u.id = p_usuario_id;
  v_is_privileged := v_role_id IN (3, 4, 5);
  IF p_search IS NOT NULL AND p_search <> '' THEN v_search_lower := lower(trim(p_search)); BEGIN v_search_num := v_search_lower::bigint; EXCEPTION WHEN OTHERS THEN v_search_num := NULL; END; END IF;
  v_extra_where := build_dynamic_where(p_filters, p_segmento_id, 'lead');
  IF v_extra_where <> '' THEN
    RETURN QUERY EXECUTE format(
      'SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text, lf.faturamento::text, lf.source_tag::text, src.nome::text, lf.campaign::text, lf."leadNumber", lf.nutshell_lead_id, lf.status_id, ls.status::text, lf.sdr_id, u_sdr.nome::text, lf.closer_id, lf.possui100k, lf.step_submitted::int, count(*) OVER()::bigint FROM analytics.leads_formulario lf LEFT JOIN analytics.lead_status ls ON ls.id = lf.status_id LEFT JOIN analytics.sources src ON src.tag = lf.source_tag LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id WHERE (lf.deletado IS NOT TRUE) AND ($1 OR lf.sdr_id = $2 OR lf.assignee_id = $2) AND ($3 IS NULL OR lower(lf.nome) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.email) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.telefone) LIKE ''%%'' || $3 || ''%%'' OR lower(lf.empresa) LIKE ''%%'' || $3 || ''%%'' OR ($4 IS NOT NULL AND lf."leadNumber" = $4)) %s ORDER BY CASE WHEN $5 = ''created_at'' AND $6 = ''desc'' THEN lf.created_at END DESC NULLS LAST, CASE WHEN $5 = ''created_at'' AND $6 = ''asc'' THEN lf.created_at END ASC NULLS LAST, CASE WHEN $5 = ''nome'' AND $6 = ''asc'' THEN lf.nome END ASC NULLS LAST, CASE WHEN $5 = ''nome'' AND $6 = ''desc'' THEN lf.nome END DESC NULLS LAST, CASE WHEN $5 = ''lead_number'' AND $6 = ''desc'' THEN lf."leadNumber" END DESC NULLS LAST, CASE WHEN $5 = ''lead_number'' AND $6 = ''asc'' THEN lf."leadNumber" END ASC NULLS LAST, lf.id DESC LIMIT $7 OFFSET $8', v_extra_where
    ) USING v_is_privileged, v_nutshell_id, v_search_lower, v_search_num, p_sort_field, p_sort_dir, p_limit, p_offset;
  ELSE
    RETURN QUERY SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text, lf.faturamento::text, lf.source_tag::text AS source, src.nome::text AS source_name, lf.campaign::text, lf."leadNumber" AS lead_number, lf.nutshell_lead_id, lf.status_id, ls.status::text AS status_name, lf.sdr_id, u_sdr.nome::text AS sdr_name, lf.closer_id, lf.possui100k, lf.step_submitted::int, count(*) OVER()::bigint AS total_count FROM analytics.leads_formulario lf LEFT JOIN analytics.lead_status ls ON ls.id = lf.status_id LEFT JOIN analytics.sources src ON src.tag = lf.source_tag LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id WHERE (lf.deletado IS NOT TRUE) AND (v_is_privileged OR lf.sdr_id = v_nutshell_id OR lf.assignee_id = v_nutshell_id) AND (v_search_lower IS NULL OR lower(lf.nome) LIKE '%' || v_search_lower || '%' OR lower(lf.email) LIKE '%' || v_search_lower || '%' OR lower(lf.telefone) LIKE '%' || v_search_lower || '%' OR lower(lf.empresa) LIKE '%' || v_search_lower || '%' OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)) ORDER BY CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'desc' THEN lf.created_at END DESC NULLS LAST, CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'asc' THEN lf.created_at END ASC NULLS LAST, CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'asc' THEN lf.nome END ASC NULLS LAST, CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'desc' THEN lf.nome END DESC NULLS LAST, CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'desc' THEN lf."leadNumber" END DESC NULLS LAST, CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'asc' THEN lf."leadNumber" END ASC NULLS LAST, lf.id DESC LIMIT p_limit OFFSET p_offset;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_leads_list(p_usuario_id bigint, p_start_date text, p_end_date text, p_status_id bigint DEFAULT NULL, p_campaign text DEFAULT NULL)
RETURNS TABLE(id bigint, created_at timestamptz, nome text, email text, telefone text, empresa text, faturamento text, source text, campaign text, lead_number bigint, nutshell_lead_id bigint, status_id bigint, sdr_id integer, sdr_name text, closer_id bigint, possui100k boolean, step_submitted smallint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('lead.ver', v_uid);
  RETURN QUERY SELECT lf.id, lf.created_at, lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text, lf.faturamento::text, lf.source::text, lf.campaign::text, lf."leadNumber" AS lead_number, lf.nutshell_lead_id, lf.status_id, lf.sdr_id, lf.sdr_name::text, lf.closer_id, lf.possui100k, lf.step_submitted FROM analytics.leads_formulario lf WHERE (lf.deletado IS NOT TRUE) AND lf.created_at >= (p_start_date || 'T00:00:00-03:00')::timestamptz AND lf.created_at <= (p_end_date || 'T23:59:59-03:00')::timestamptz AND (p_status_id IS NULL OR lf.status_id = p_status_id) AND (p_campaign IS NULL OR lf.campaign = p_campaign) ORDER BY lf.created_at DESC LIMIT 200;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_reunioes_kanban(p_usuario_id bigint, p_status_id bigint DEFAULT NULL, p_is_null_status boolean DEFAULT false, p_limit integer DEFAULT 10, p_offset integer DEFAULT 0, p_search text DEFAULT NULL, p_filters jsonb DEFAULT NULL, p_segmento_id bigint DEFAULT NULL)
RETURNS TABLE(id bigint, lead_id bigint, lead_number bigint, lead_nome text, lead_empresa text, closer_id bigint, closer_nome text, sdr_id bigint, sdr_nome text, data_inicial_agendada timestamptz, data_realizada timestamptz, status_id bigint, status_label text, tipo_id bigint, tipo_nome text, duracao numeric, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_uid bigint; v_extra_where text := ''; v_sql text;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id(); PERFORM auth_check_permissao('reuniao.ver', v_uid);
  IF p_filters IS NOT NULL OR p_segmento_id IS NOT NULL THEN v_extra_where := public.build_dynamic_where('reuniao', p_filters, p_segmento_id); END IF;
  IF p_is_null_status THEN v_extra_where := v_extra_where || ' AND r.status_id IS NULL';
  ELSIF p_status_id IS NOT NULL THEN v_extra_where := v_extra_where || ' AND r.status_id = ' || p_status_id; END IF;
  IF p_search IS NOT NULL AND p_search <> '' THEN v_extra_where := v_extra_where || ' AND (lf.nome ILIKE ''%' || replace(p_search,'''','''''') || '%'' OR lf.empresa ILIKE ''%' || replace(p_search,'''','''''') || '%'' OR r.lead_number::text = ''' || replace(p_search,'''','''''') || ''')'; END IF;
  v_sql := 'SELECT r.id, r.lead_id, r.lead_number, lf.nome AS lead_nome, lf.empresa AS lead_empresa, r.closer_id, uc.nome AS closer_nome, r.sdr_id, us.nome AS sdr_nome, r.data_inicial_agendada, r.data_realizada, r.status_id, COALESCE(rs.label,''—'') AS status_label, r.tipo_id, COALESCE(rt.nome,''—'') AS tipo_nome, r.duracao, COUNT(*) OVER() AS total_count FROM analytics.reuniao_novo r LEFT JOIN analytics.lead_flat lf ON lf.id = r.lead_id LEFT JOIN analytics.reuniao_status rs ON rs.id = r.status_id LEFT JOIN analytics.reuniao_tipo rt ON rt.id = r.tipo_id LEFT JOIN analytics.usuarios uc ON uc.id = r.closer_id LEFT JOIN analytics.usuarios us ON us.id = r.sdr_id WHERE 1=1 ' || v_extra_where || ' ORDER BY r.data_inicial_agendada DESC LIMIT ' || p_limit || ' OFFSET ' || p_offset;
  RETURN QUERY EXECUTE v_sql;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_sdr_individual_metrics(p_user_id integer, start_date text, end_date text)
RETURNS TABLE(nutshell_id integer, nome text, cargo text, photo_url text, data_admissao date, rr_count bigint, ra_count bigint, noshow_count bigint, won_count bigint, leads_total bigint, bant_total bigint, avg_tempo_agendamento numeric, avg_tempo_contato numeric, avg_tempo_fechamento numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE v_nutshell_id integer; v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao(); v_uid := auth_get_usuario_id();
  IF v_uid <> p_user_id::bigint THEN PERFORM auth_check_permissao('dashboard.individual', v_uid); END IF;
  SELECT u.nutshell_id::integer INTO v_nutshell_id FROM analytics.usuarios u WHERE u.id = p_user_id;
  IF v_nutshell_id IS NULL THEN RETURN; END IF;
  RETURN QUERY SELECT v_nutshell_id AS nutshell_id, u.nome::text, r.nome::text AS cargo, u.foto_url::text AS photo_url, u.created_at::date AS data_admissao,
    (SELECT count(*) FROM analytics.reuniao re WHERE re.sdr_id = v_nutshell_id AND re.data_realizada >= (start_date || 'T00:00:00-03:00')::timestamptz AND re.data_realizada <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint,
    (SELECT count(*) FROM analytics.reuniao_agendada ra WHERE ra.sdr_id = v_nutshell_id AND ra.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz AND ra.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint,
    (SELECT count(*) FROM analytics.noshow ns WHERE ns.sdr_id = v_nutshell_id AND ns.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND ns.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint,
    (SELECT count(*) FROM analytics.wons w WHERE w.sdr_id = v_nutshell_id AND w.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz AND w.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint,
    (SELECT count(*) FROM analytics.leads_formulario lf WHERE lf.sdr_id = v_nutshell_id AND lf.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz AND lf.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint,
    (SELECT count(*) FROM analytics.bant b WHERE b.sdr_id = v_nutshell_id AND b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz)::bigint,
    COALESCE((SELECT round(avg(EXTRACT(EPOCH FROM (ra2.agendada_para - lf2.created_at)) / 3600.0)::numeric, 1) FROM analytics.leads_formulario lf2 JOIN analytics.reuniao_agendada ra2 ON lf2.nutshell_lead_id = ra2.lead_id WHERE ra2.sdr_id = v_nutshell_id AND ra2.agendada_para >= (start_date || 'T00:00:00-03:00')::timestamptz AND ra2.agendada_para <= (end_date || 'T23:59:59-03:00')::timestamptz AND ra2.agendada_para >= lf2.created_at), 0)::numeric,
    COALESCE((SELECT round(avg(EXTRACT(EPOCH FROM (b2.logado_em - lf3.created_at)) / 3600.0)::numeric, 1) FROM analytics.leads_formulario lf3 JOIN analytics.bant b2 ON lf3.nutshell_lead_id = b2.lead_id WHERE b2.sdr_id = v_nutshell_id AND b2.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz AND b2.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz AND b2.logado_em >= lf3.created_at), 0)::numeric,
    COALESCE((SELECT round(avg(EXTRACT(EPOCH FROM (w2.data_won - lf4.created_at)) / 3600.0)::numeric, 1) FROM analytics.leads_formulario lf4 JOIN analytics.wons w2 ON lf4.nutshell_lead_id = w2.lead_id::bigint WHERE w2.sdr_id = v_nutshell_id AND w2.data_won >= (start_date || 'T00:00:00-03:00')::timestamptz AND w2.data_won <= (end_date || 'T23:59:59-03:00')::timestamptz AND w2.data_won >= lf4.created_at), 0)::numeric
  FROM analytics.usuarios u LEFT JOIN analytics.roles r ON r.id = u.role_id WHERE u.id = p_user_id;
END;
$$;

-- ============================================================
-- PART 4: AUTH-ONLY READ RPCs
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_all_usuarios()
RETURNS TABLE(id bigint, nome text, email text, foto_url text, role_id bigint, role_nome text, ativo boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY SELECT u.id, u.nome::text, u.email::text, u.foto_url::text, u.role_id, COALESCE(r.nome, '')::text AS role_nome, u.ativo FROM analytics.usuarios u LEFT JOIN analytics.roles r ON r.id = u.role_id WHERE u.deletado = false ORDER BY u.nome;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_lead_statuses()
RETURNS TABLE(id bigint, status text, ordem smallint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY SELECT ls.id, ls.status::text, ls.ordem FROM analytics.lead_status ls ORDER BY ls.ordem;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_reuniao_statuses()
RETURNS TABLE(id bigint, label text, ordem smallint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY SELECT rs.id, rs.label::text, rs.ordem FROM analytics.reuniao_status rs ORDER BY rs.ordem;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_n8n_credentials()
RETURNS TABLE(apikey text, header text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY SELECT i.apikey::text, i.header::text FROM analytics.integracoes i WHERE i.servico = 'n8n' LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_times_list()
RETURNS TABLE(id bigint, nome text, nutshell_id bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY SELECT t.id, t.nome::text, t.nutshell_id FROM analytics.time t ORDER BY t.nome;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_roles_list()
RETURNS TABLE(id bigint, nome text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY SELECT r.id, r.nome::text FROM analytics.roles r ORDER BY r.nome;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_permissoes_by_type(p_permissao text)
RETURNS TABLE(id bigint, usuario_id bigint, segmento_id bigint, time_id bigint, role_id bigint, escopo text, relacao_tipo text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY SELECT up.id, up.usuario_id, up.segmento_id, up.time_id, up.role_id, up.escopo::text, up.relacao_tipo::text FROM analytics.usuarios_permissoes up WHERE up.permissao = p_permissao ORDER BY up.usuario_id;
END;
$$;

-- ============================================================
-- PART 5: REVOKE anon / GRANT authenticated + service_role
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.get_leads_kanban(bigint,bigint,boolean,integer,integer,text,jsonb,bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_leads_paginated(bigint,integer,integer,text,text,text,jsonb,bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_leads_list(bigint,text,text,bigint,text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_reunioes_list(bigint,bigint,integer,integer,text,jsonb,bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_reunioes_kanban(bigint,bigint,boolean,integer,integer,text,jsonb,bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_all_usuarios() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_lead_statuses() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_reuniao_statuses() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_times_list() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_roles_list() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_n8n_credentials() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_permissoes_by_type(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_time_membros() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_sdr_individual_metrics(integer,text,text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.cancel_sdr_reuniao(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.delete_sdr_reuniao(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.delete_closer_won(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.upsert_lead_status(bigint,text,smallint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.delete_lead_status(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.reorder_lead_statuses(bigint[]) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.upsert_reuniao_status(bigint,text,smallint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.delete_reuniao_status(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.reorder_reuniao_statuses(bigint[]) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.upsert_segmento(bigint,text,text,text,boolean) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.delete_segmento(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.upsert_time(bigint,text,bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.delete_time(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.set_time_membros(bigint,bigint[]) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.upsert_usuario(bigint,text,text,bigint,boolean) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.delete_usuario(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.upsert_usuario_permissao(bigint,text,text,text,bigint,bigint,bigint,bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.delete_usuario_permissao(bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.update_lead_status_id(bigint,bigint) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.insert_reuniao_agendada(bigint,bigint,bigint,bigint,timestamptz) FROM anon, public;

GRANT EXECUTE ON FUNCTION public.get_leads_kanban(bigint,bigint,boolean,integer,integer,text,jsonb,bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_leads_paginated(bigint,integer,integer,text,text,text,jsonb,bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_leads_list(bigint,text,text,bigint,text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_reunioes_list(bigint,bigint,integer,integer,text,jsonb,bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_reunioes_kanban(bigint,bigint,boolean,integer,integer,text,jsonb,bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_all_usuarios() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_lead_statuses() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_reuniao_statuses() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_times_list() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_roles_list() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_n8n_credentials() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_permissoes_by_type(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_time_membros() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_sdr_individual_metrics(integer,text,text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_sdr_reuniao(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_sdr_reuniao(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_closer_won(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.upsert_lead_status(bigint,text,smallint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_lead_status(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reorder_lead_statuses(bigint[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.upsert_reuniao_status(bigint,text,smallint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_reuniao_status(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reorder_reuniao_statuses(bigint[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.upsert_segmento(bigint,text,text,text,boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_segmento(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.upsert_time(bigint,text,bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_time(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_time_membros(bigint,bigint[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.upsert_usuario(bigint,text,text,bigint,boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_usuario(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.upsert_usuario_permissao(bigint,text,text,text,bigint,bigint,bigint,bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_usuario_permissao(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_lead_status_id(bigint,bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.insert_reuniao_agendada(bigint,bigint,bigint,bigint,timestamptz) TO authenticated, service_role;
