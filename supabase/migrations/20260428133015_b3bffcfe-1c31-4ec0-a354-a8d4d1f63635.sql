
-- Adiciona "permissao": "pagamento.deletar" à ação de delete em ambos layouts (idempotente).
UPDATE public.dynamic_ui_layout
SET config = jsonb_set(
  config,
  '{groups,pagamento,card,actions}',
  (
    SELECT jsonb_agg(
      CASE WHEN elem->>'tipo' = 'delete'
           THEN elem || jsonb_build_object('permissao','pagamento.deletar')
           ELSE elem
      END
    )
    FROM jsonb_array_elements(config->'groups'->'pagamento'->'card'->'actions') elem
  ),
  false
)
WHERE code IN ('won_pagamentos_geral','won_pagamento_default')
  AND config->'groups'->'pagamento'->'card'->'actions' IS NOT NULL;
