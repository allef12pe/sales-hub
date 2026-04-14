
-- 1. get_all_tags
CREATE OR REPLACE FUNCTION public.get_all_tags()
RETURNS TABLE(tag text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
    SELECT DISTINCT t.tag
    FROM analytics.lead_tags t
    ORDER BY t.tag;
END;
$$;

REVOKE ALL ON FUNCTION public.get_all_tags() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_all_tags() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_tags() TO service_role;

-- 2. add_lead_tag
CREATE OR REPLACE FUNCTION public.add_lead_tag(p_lead_id integer, p_tag text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_usuario_id integer;
BEGIN
  IF v_uid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_uid AND raw_app_meta_data->>'role' = 'service_role') THEN
    v_usuario_id := auth_get_usuario_id();
    PERFORM auth_check_permissao('lead.editar', v_usuario_id);
  END IF;

  INSERT INTO analytics.lead_tags (lead_id, tag)
  VALUES (p_lead_id, p_tag)
  ON CONFLICT DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.add_lead_tag(integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_lead_tag(integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_lead_tag(integer, text) TO service_role;

-- 3. remove_lead_tag
CREATE OR REPLACE FUNCTION public.remove_lead_tag(p_lead_id integer, p_tag text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_usuario_id integer;
BEGIN
  IF v_uid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_uid AND raw_app_meta_data->>'role' = 'service_role') THEN
    v_usuario_id := auth_get_usuario_id();
    PERFORM auth_check_permissao('lead.editar', v_usuario_id);
  END IF;

  DELETE FROM analytics.lead_tags
  WHERE lead_id = p_lead_id AND tag = p_tag;
END;
$$;

REVOKE ALL ON FUNCTION public.remove_lead_tag(integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.remove_lead_tag(integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_lead_tag(integer, text) TO service_role;

-- 4. update_lead_assignee
CREATE OR REPLACE FUNCTION public.update_lead_assignee(p_lead_id integer, p_assignee_id integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_usuario_id integer;
BEGIN
  IF v_uid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_uid AND raw_app_meta_data->>'role' = 'service_role') THEN
    v_usuario_id := auth_get_usuario_id();
    PERFORM auth_check_permissao('lead.editar', v_usuario_id);
  END IF;

  UPDATE analytics.leads_formulario
  SET assignee_id = p_assignee_id
  WHERE id = p_lead_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_lead_assignee(integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_lead_assignee(integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_lead_assignee(integer, integer) TO service_role;

-- 5. Drop old update_lead_status_id and recreate with permission check
DROP FUNCTION IF EXISTS public.update_lead_status_id(integer, integer);

CREATE OR REPLACE FUNCTION public.update_lead_status_id(p_lead_id integer, p_status_id integer DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_usuario_id integer;
BEGIN
  IF v_uid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_uid AND raw_app_meta_data->>'role' = 'service_role') THEN
    v_usuario_id := auth_get_usuario_id();
    PERFORM auth_check_permissao('lead.editar', v_usuario_id);
  END IF;

  UPDATE analytics.leads_formulario
  SET status_id = p_status_id
  WHERE id = p_lead_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_lead_status_id(integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_lead_status_id(integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_lead_status_id(integer, integer) TO service_role;
