-- Garante que role Admin (3) tenha TODAS as permissões granulares por padrão
INSERT INTO analytics.permissoes_padrao (entidade_tipo, entidade_id, permissao, escopo)
SELECT 'role', 3, p.permissao, 'todos'
FROM analytics.permissoes p
ON CONFLICT DO NOTHING;