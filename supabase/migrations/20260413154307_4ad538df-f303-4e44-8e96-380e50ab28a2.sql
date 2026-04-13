CREATE OR REPLACE FUNCTION public.get_n8n_credentials()
RETURNS TABLE(apikey text, header text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
  SELECT i.apikey::text, i.header::text
  FROM analytics.integracoes i
  WHERE i.servico = 'n8n'
  LIMIT 1;
$$;