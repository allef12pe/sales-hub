CREATE OR REPLACE FUNCTION public.get_leads_distinct_campaigns()
RETURNS TABLE(campaign text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT DISTINCT COALESCE(campaign, 'Sem Campanha') AS campaign
  FROM analytics.leads_formulario
  WHERE campaign IS NOT NULL
  ORDER BY campaign;
$$;