
CREATE OR REPLACE FUNCTION public.get_lead_id_by_number(p_lead_number integer)
RETURNS TABLE(id integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT l.id FROM analytics.leads_formulario l WHERE l."leadNumber" = p_lead_number LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_lead_id_by_number(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lead_id_by_number(integer) TO authenticated, service_role;
