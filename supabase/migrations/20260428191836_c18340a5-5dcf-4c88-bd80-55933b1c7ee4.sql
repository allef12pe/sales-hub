-- 1) Catálogo: registrar pagamento.criar e pagamento.editar
INSERT INTO analytics.permissoes (permissao, descricao)
VALUES
  ('pagamento.criar', 'Criar pagamento'),
  ('pagamento.editar', 'Editar pagamento')
ON CONFLICT (permissao) DO NOTHING;

-- 2) entidade_atributo: campos editáveis de pagamento exigem pagamento.editar
UPDATE analytics.entidade_atributo
SET permissao_editar = 'pagamento.editar'
WHERE entidade_tipo = 'pagamento'
  AND code IN (
    'forma_pagamento','valor_pagamento','parcelas','sinal',
    'link_pagamento','link_comprovante','link_gerado'
  )
  AND (permissao_editar IS NULL OR permissao_editar = '');

-- 3) permissoes_padrao: conceder permissões de pagamento aos roles administrativos
-- Admin (3): todas as 4
INSERT INTO analytics.permissoes_padrao (entidade_tipo, entidade_id, permissao, escopo)
VALUES
  ('role', 3, 'pagamento.criar', 'todos'),
  ('role', 3, 'pagamento.editar', 'todos'),
  ('role', 4, 'pagamento.criar', 'todos'),
  ('role', 4, 'pagamento.editar', 'todos'),
  ('role', 4, 'pagamento.validar', 'todos'),
  ('role', 5, 'pagamento.criar', 'todos'),
  ('role', 5, 'pagamento.editar', 'todos'),
  ('role', 5, 'pagamento.validar', 'todos')
ON CONFLICT DO NOTHING;