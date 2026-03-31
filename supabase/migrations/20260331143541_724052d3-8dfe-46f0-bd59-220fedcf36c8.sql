CREATE OR REPLACE FUNCTION public.get_usuarios_by_funcao(p_funcao text)
 RETURNS TABLE(id integer, nome text, nutshell_id integer, photo_url text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT u.id::integer, u.nome::text, u.nutshell_id::integer, u.photo_url::text
  FROM analytics.usuarios_provisorio u
  WHERE upper(u.funcao) = upper(p_funcao)
    AND u.ativo = true
  ORDER BY u.nome;
$$;