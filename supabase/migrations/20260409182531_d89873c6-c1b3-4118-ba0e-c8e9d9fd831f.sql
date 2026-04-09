
-- RPCs for lead_status (columns: id, status, ordem, created_at)
CREATE OR REPLACE FUNCTION public.get_lead_statuses()
RETURNS TABLE(id bigint, status text, ordem smallint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id, status, ordem FROM analytics.lead_status ORDER BY ordem, id;
$$;

CREATE OR REPLACE FUNCTION public.upsert_lead_status(p_id bigint DEFAULT NULL, p_status text DEFAULT '', p_ordem smallint DEFAULT 0)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_id IS NOT NULL AND p_id > 0 THEN
    UPDATE analytics.lead_status SET status=p_status, ordem=p_ordem WHERE id=p_id;
  ELSE
    INSERT INTO analytics.lead_status(status, ordem) VALUES (p_status, p_ordem);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_lead_status(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM analytics.lead_status WHERE id = p_id;
END;
$$;

-- RPCs for reuniao_status (columns: chave, label, ordem, created_at — no id)
CREATE OR REPLACE FUNCTION public.get_reuniao_statuses()
RETURNS TABLE(chave text, label text, ordem smallint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT chave, label, ordem FROM analytics.reuniao_status ORDER BY ordem;
$$;

CREATE OR REPLACE FUNCTION public.upsert_reuniao_status(p_chave text, p_label text DEFAULT '', p_ordem smallint DEFAULT 0, p_is_new boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_is_new THEN
    INSERT INTO analytics.reuniao_status(chave, label, ordem) VALUES (p_chave, p_label, p_ordem);
  ELSE
    UPDATE analytics.reuniao_status SET label=p_label, ordem=p_ordem WHERE chave=p_chave;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_reuniao_status(p_chave text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM analytics.reuniao_status WHERE chave = p_chave;
END;
$$;

-- RPCs for segmentos CRUD
CREATE OR REPLACE FUNCTION public.upsert_segmento(p_id bigint DEFAULT NULL, p_nome text DEFAULT '', p_descricao text DEFAULT '', p_entidade_tipo text DEFAULT 'lead', p_ativo boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_id IS NOT NULL AND p_id > 0 THEN
    UPDATE analytics.segmentos SET nome=p_nome, descricao=p_descricao, entidade_tipo=p_entidade_tipo, ativo=p_ativo, updated_at=now() WHERE id=p_id;
  ELSE
    INSERT INTO analytics.segmentos(nome, descricao, entidade_tipo, ativo) VALUES (p_nome, p_descricao, p_entidade_tipo, p_ativo);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_segmento(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM analytics.segmentos WHERE id = p_id;
END;
$$;

-- RPCs for times CRUD (table: analytics.time)
CREATE OR REPLACE FUNCTION public.upsert_time(p_id bigint DEFAULT NULL, p_nome text DEFAULT '', p_nutshell_id bigint DEFAULT NULL)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_id bigint;
BEGIN
  IF p_id IS NOT NULL AND p_id > 0 THEN
    UPDATE analytics.time SET nome=p_nome, nutshell_id=p_nutshell_id, updated_at=now() WHERE id=p_id;
    v_id := p_id;
  ELSE
    INSERT INTO analytics.time(nome, nutshell_id) VALUES (p_nome, p_nutshell_id) RETURNING id INTO v_id;
  END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_time(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM analytics.time_membros WHERE time_id = p_id;
  DELETE FROM analytics.time WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_time_membros(p_time_id bigint, p_usuario_ids bigint[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM analytics.time_membros WHERE time_id = p_time_id;
  INSERT INTO analytics.time_membros(time_id, usuario_id)
    SELECT p_time_id, unnest(p_usuario_ids);
END;
$$;

-- RPCs for usuarios CRUD
CREATE OR REPLACE FUNCTION public.upsert_usuario(p_id bigint DEFAULT NULL, p_nome text DEFAULT '', p_email text DEFAULT '', p_role_id bigint DEFAULT NULL, p_ativo boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_id IS NOT NULL AND p_id > 0 THEN
    UPDATE analytics.usuarios SET nome=p_nome, email=p_email, role_id=p_role_id, ativo=p_ativo, updated_at=now() WHERE id=p_id;
  ELSE
    INSERT INTO analytics.usuarios(nome, email, role_id, ativo, deletado) VALUES (p_nome, p_email, p_role_id, p_ativo, false);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_usuario(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE analytics.usuarios SET deletado = true, ativo = false WHERE id = p_id;
END;
$$;
