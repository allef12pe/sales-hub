
-- 1) Migrar atribuições legadas won.* -> venda.*
UPDATE analytics.usuarios_permissoes SET permissao = 'venda.criar'   WHERE permissao = 'won.lancar';
UPDATE analytics.usuarios_permissoes SET permissao = 'venda.editar'  WHERE permissao = 'won.editar';
UPDATE analytics.usuarios_permissoes SET permissao = 'venda.deletar' WHERE permissao = 'won.deletar';

UPDATE analytics.permissoes_padrao SET permissao = 'venda.criar'   WHERE permissao = 'won.lancar';
UPDATE analytics.permissoes_padrao SET permissao = 'venda.editar'  WHERE permissao = 'won.editar';
UPDATE analytics.permissoes_padrao SET permissao = 'venda.deletar' WHERE permissao = 'won.deletar';

-- 2) Remover permissões legadas
DELETE FROM analytics.permissoes WHERE permissao IN ('won.lancar','won.editar','won.deletar');

-- 3) Catálogo de permissões orientado ao banco (em public, igual aos demais RPCs)
DROP FUNCTION IF EXISTS public.get_permissoes_catalog();
CREATE OR REPLACE FUNCTION public.get_permissoes_catalog()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, analytics
AS $$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'permissao', p.permissao,
        'descricao', p.descricao,
        'grupo', CASE
          WHEN p.permissao LIKE 'lead.%'                                  THEN 'Leads'
          WHEN p.permissao LIKE 'reuniao.%' OR p.permissao LIKE 'agenda.%' THEN 'Reuniões'
          WHEN p.permissao LIKE 'venda.%'   OR p.permissao LIKE 'pagamento.%' THEN 'Vendas'
          WHEN p.permissao LIKE 'dashboard.%'                             THEN 'Dashboards'
          WHEN p.permissao LIKE 'usuario.%' OR p.permissao LIKE 'segmento.%' OR p.permissao LIKE 'admin.%' THEN 'Administração'
          ELSE 'Outros'
        END
      )
      ORDER BY
        CASE
          WHEN p.permissao LIKE 'lead.%'                                  THEN 1
          WHEN p.permissao LIKE 'reuniao.%' OR p.permissao LIKE 'agenda.%' THEN 2
          WHEN p.permissao LIKE 'venda.%'   OR p.permissao LIKE 'pagamento.%' THEN 3
          WHEN p.permissao LIKE 'dashboard.%'                             THEN 4
          WHEN p.permissao LIKE 'usuario.%' OR p.permissao LIKE 'segmento.%' OR p.permissao LIKE 'admin.%' THEN 5
          ELSE 99
        END,
        p.permissao
    ),
    '[]'::jsonb
  )
  FROM analytics.permissoes p;
$$;

GRANT EXECUTE ON FUNCTION public.get_permissoes_catalog() TO authenticated, anon;
