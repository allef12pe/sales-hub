
-- Drop old versions to avoid ambiguity
DROP FUNCTION IF EXISTS public.get_default_permissions_by_entity(text, bigint);
DROP FUNCTION IF EXISTS public.get_default_permissions_by_entity(text, integer);
DROP FUNCTION IF EXISTS public.set_default_permissions(text, bigint, jsonb);
DROP FUNCTION IF EXISTS public.set_default_permissions(text, integer, jsonb);

-- Recreate get_default_permissions_by_entity
CREATE OR REPLACE FUNCTION public.get_default_permissions_by_entity(p_entity_type text, p_entity_id integer)
RETURNS TABLE(permissao text, escopo text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pp.permissao, pp.escopo
  FROM analytics.permissoes_padrao pp
  WHERE pp.entidade_tipo = p_entity_type
    AND pp.entidade_id = p_entity_id;
$$;

-- Recreate set_default_permissions
CREATE OR REPLACE FUNCTION public.set_default_permissions(p_entity_type text, p_entity_id integer, p_permissions jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM analytics.permissoes_padrao
  WHERE entidade_tipo = p_entity_type
    AND entidade_id = p_entity_id;

  INSERT INTO analytics.permissoes_padrao (entidade_tipo, entidade_id, permissao, escopo)
  SELECT p_entity_type, p_entity_id, (elem->>'permissao')::text, (elem->>'escopo')::text
  FROM jsonb_array_elements(p_permissions) AS elem;
END;
$$;
