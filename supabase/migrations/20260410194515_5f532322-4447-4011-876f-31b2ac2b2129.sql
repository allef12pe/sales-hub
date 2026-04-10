
-- 1. Fix get_entidade_atributos: replace wrong table name, fix ORDER BY
CREATE OR REPLACE FUNCTION public.get_entidade_atributos(p_entidade_tipo text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', ea.id,
      'code', ea.code,
      'label', ea.label,
      'dado_tipo', ea.dado_tipo,
      'operadores', (
        SELECT COALESCE(jsonb_agg(eao.operador), '[]'::jsonb)
        FROM analytics.entidade_atributo_operador eao
        WHERE eao.entidade_atributo_id = ea.id
      ),
      'opcoes', CASE WHEN ea.dado_tipo = 'enum' THEN (
        SELECT COALESCE(jsonb_agg(
          jsonb_build_object('valor', o.valor, 'label', o.label)
          ORDER BY o.ordem
        ), '[]'::jsonb)
        FROM analytics.entidade_atributo_opcao o
        WHERE o.entidade_atributo_id = ea.id
      ) ELSE NULL END
    ) ORDER BY ea.id
  ), '[]'::jsonb)
  FROM analytics.entidade_atributo ea
  WHERE ea.entidade_tipo = p_entidade_tipo;
$$;

-- 2. Insert missing lead attributes
INSERT INTO analytics.entidade_atributo (entidade_tipo, code, label, dado_tipo, sql_expression)
VALUES
  ('lead', 'nome', 'Nome', 'text', 'lf.nome'),
  ('lead', 'email', 'Email', 'text', 'lf.email'),
  ('lead', 'telefone', 'Telefone', 'text', 'lf.telefone'),
  ('lead', 'empresa', 'Empresa', 'text', 'lf.empresa'),
  ('lead', 'created_at', 'Criado em', 'timestamptz', 'lf.created_at'),
  ('lead', 'status_id', 'Status', 'numeric', 'lf.status_id'),
  ('lead', 'sdr_id', 'SDR', 'numeric', 'lf.sdr_id'),
  ('lead', 'campaign', 'Campanha', 'text', 'lf.campaign'),
  ('lead', 'source', 'Source', 'text', 'lf.source_tag')
ON CONFLICT DO NOTHING;

-- 3. Insert operators for text attributes
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='), ('!='), ('ilike'), ('is null'), ('is not null')) AS op(operador)
WHERE ea.entidade_tipo = 'lead' AND ea.dado_tipo = 'text'
  AND ea.code IN ('nome', 'email', 'telefone', 'empresa', 'campaign', 'source')
ON CONFLICT DO NOTHING;

-- 4. Insert operators for timestamptz attributes
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='), ('!='), ('>'), ('<'), ('>='), ('<='), ('is null'), ('is not null')) AS op(operador)
WHERE ea.entidade_tipo = 'lead' AND ea.dado_tipo = 'timestamptz'
  AND ea.code IN ('created_at')
ON CONFLICT DO NOTHING;

-- 5. Insert operators for numeric attributes
INSERT INTO analytics.entidade_atributo_operador (entidade_atributo_id, operador)
SELECT ea.id, op.operador
FROM analytics.entidade_atributo ea
CROSS JOIN (VALUES ('='), ('!='), ('>'), ('<'), ('>='), ('<='), ('is null'), ('is not null')) AS op(operador)
WHERE ea.entidade_tipo = 'lead' AND ea.dado_tipo = 'numeric'
  AND ea.code IN ('status_id', 'sdr_id')
ON CONFLICT DO NOTHING;
