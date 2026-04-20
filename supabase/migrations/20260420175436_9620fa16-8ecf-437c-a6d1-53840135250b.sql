
-- 1) Cadastrar atributo link_gerado para pagamento (read-only, enum)
INSERT INTO analytics.entidade_atributo
  (entidade_tipo, code, label, dado_tipo, ui_control, sql_expression, cardinalidade, editavel, visivel, render_config)
VALUES
  ('pagamento', 'link_gerado', 'Status do link', 'enum', 'select_static', 'pg.link_gerado', 'multi', false, true, '{}'::jsonb)
ON CONFLICT (entidade_tipo, code) DO UPDATE
  SET dado_tipo = EXCLUDED.dado_tipo,
      ui_control = EXCLUDED.ui_control,
      sql_expression = EXCLUDED.sql_expression,
      cardinalidade = EXCLUDED.cardinalidade,
      editavel = EXCLUDED.editavel,
      visivel = EXCLUDED.visivel;

-- 2) Opções do enum link_gerado
INSERT INTO analytics.entidade_atributo_opcao (entidade_atributo_id, valor, label)
SELECT ea.id, v.valor, v.label
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES
  ('pendente',      'Pendente'),
  ('processando',   'Processando'),
  ('sucesso',       'Gerado'),
  ('erro',          'Erro'),
  ('nao solicitado','Não solicitado')
) AS v(valor, label)
WHERE ea.entidade_tipo='pagamento' AND ea.code='link_gerado'
ON CONFLICT DO NOTHING;

-- 3) Atualiza badges no card de pagamento
UPDATE analytics.entidade_lista_config
SET badges = '[
  {"campo":"sinal","valor":"true","label":"Sinal","variant":"secondary"},
  {"campo":"pago","valor":"true","label":"Pago","variant":"success"},
  {"campo":"validado","valor":"true","label":"Validado","variant":"outline"},
  {"campo":"link_gerado","valor":"sucesso","label":"Comprovante gerado","variant":"success"},
  {"campo":"link_gerado","valor":"pendente","label":"Aguardando","variant":"secondary"},
  {"campo":"link_gerado","valor":"processando","label":"Processando","variant":"secondary"},
  {"campo":"link_gerado","valor":"erro","label":"Erro","variant":"destructive"}
]'::jsonb
WHERE entidade_origem='pagamento';

-- 4) Liga inline_edit em massa para campos editáveis
UPDATE analytics.entidade_atributo
SET render_config = COALESCE(render_config,'{}'::jsonb) || '{"display_mode":"inline_edit"}'::jsonb
WHERE entidade_tipo IN ('won','pagamento','cliente','contrato','lead_perfil')
  AND editavel = true
  AND dado_tipo NOT IN ('boolean')
  AND COALESCE(ui_control,'') NOT IN ('file_upload','boolean')
  AND code <> 'link_gerado';
