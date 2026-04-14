
-- Fix lead_tags.id default
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_sequences WHERE schemaname = 'analytics' AND sequencename = 'lead_tags_id_seq'
  ) THEN
    CREATE SEQUENCE analytics.lead_tags_id_seq;
  END IF;
END $$;

SELECT setval('analytics.lead_tags_id_seq', greatest(COALESCE((SELECT MAX(id) FROM analytics.lead_tags), 0), 1));

ALTER TABLE analytics.lead_tags ALTER COLUMN id SET DEFAULT nextval('analytics.lead_tags_id_seq');

-- Drop old versions
DROP FUNCTION IF EXISTS public.get_all_tags();
DROP FUNCTION IF EXISTS public.add_lead_tag(bigint, text);
DROP FUNCTION IF EXISTS public.add_lead_tag(integer, text);
DROP FUNCTION IF EXISTS public.remove_lead_tag(bigint, text);
DROP FUNCTION IF EXISTS public.remove_lead_tag(integer, text);
DROP FUNCTION IF EXISTS public.update_lead_assignee(bigint, bigint);
DROP FUNCTION IF EXISTS public.update_lead_assignee(integer, integer);
DROP FUNCTION IF EXISTS public.update_lead_status_id(bigint, bigint);
DROP FUNCTION IF EXISTS public.update_lead_status_id(integer, integer);

CREATE OR REPLACE FUNCTION public.get_all_tags()
RETURNS TABLE(tag text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT t.tag FROM analytics.tag t ORDER BY t.tag; $$;
REVOKE ALL ON FUNCTION public.get_all_tags() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_all_tags() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.add_lead_tag(p_lead_id integer, p_tag text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_uid integer;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  INSERT INTO analytics.tag (tag) VALUES (p_tag) ON CONFLICT DO NOTHING;
  INSERT INTO analytics.lead_tags (lead_id, tag) VALUES (p_lead_id, p_tag) ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.add_lead_tag(integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_lead_tag(integer, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.remove_lead_tag(p_lead_id integer, p_tag text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_uid integer;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  DELETE FROM analytics.lead_tags WHERE lead_id = p_lead_id AND tag = p_tag;
END;
$$;
REVOKE ALL ON FUNCTION public.remove_lead_tag(integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.remove_lead_tag(integer, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_lead_assignee(p_lead_id integer, p_assignee_id integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_uid integer;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  UPDATE analytics.leads_formulario SET assignee_id = p_assignee_id WHERE id = p_lead_id;
END;
$$;
REVOKE ALL ON FUNCTION public.update_lead_assignee(integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_lead_assignee(integer, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_lead_status_id(p_lead_id integer, p_status_id integer DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_uid integer;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  UPDATE analytics.leads_formulario SET status_id = p_status_id WHERE id = p_lead_id;
END;
$$;
REVOKE ALL ON FUNCTION public.update_lead_status_id(integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_lead_status_id(integer, integer) TO authenticated, service_role;
