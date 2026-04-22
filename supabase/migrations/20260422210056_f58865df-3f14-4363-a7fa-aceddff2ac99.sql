DROP FUNCTION IF EXISTS public.get_entity_form_fields(text);

CREATE OR REPLACE FUNCTION public.get_entity_form_fields(p_entidade_tipo text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, analytics
AS $$
  WITH ordered_fields AS (
    SELECT
      ea.id,
      ea.entidade_tipo,
      ea.code,
      ea.label,
      ea.dado_tipo,
      ea.ui_control,
      ea.lookup_config,
      ea.min_count,
      ea.editavel,
      ea.visivel,
      ea.permissao_ver,
      ea.permissao_editar,
      ea.render_config,
      row_number() OVER (ORDER BY ea.id) AS ordem
    FROM analytics.entidade_atributo ea
    WHERE ea.entidade_tipo = p_entidade_tipo
      AND COALESCE(ea.ativo, true) = true
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'entidade_atributo_id', f.id,
        'code', f.code,
        'label', f.label,
        'dado_tipo', f.dado_tipo,
        'ui_control', f.ui_control,
        'lookup_config', f.lookup_config,
        'cardinalidade', 'single',
        'min_count', COALESCE(f.min_count, 0),
        'ordem', f.ordem,
        'obrigatorio', false,
        'opcoes', COALESCE((
          SELECT jsonb_agg(
            jsonb_build_object(
              'valor', eao.valor,
              'label', eao.label
            )
            ORDER BY eao.id
          )
          FROM analytics.entidade_atributo_opcao eao
          WHERE eao.entidade_atributo_id = f.id
        ), '[]'::jsonb),
        'entidade_origem', f.entidade_tipo,
        'editavel', COALESCE(f.editavel, true),
        'visivel', COALESCE(f.visivel, true),
        'permissao_ver', f.permissao_ver,
        'permissao_editar', f.permissao_editar,
        'render_config', COALESCE(f.render_config, '{}'::jsonb)
      )
      ORDER BY f.ordem
    ),
    '[]'::jsonb
  )
  FROM ordered_fields f;
$$;

INSERT INTO public.dynamic_ui_layout (
  code,
  label,
  entity_type,
  data_source_type,
  field_metadata_source_type,
  field_metadata_entity_type,
  field_metadata_status_id,
  ativo,
  config
)
VALUES (
  'won_pagamentos_geral',
  'Pagamentos da venda',
  'won',
  'won_pagamentos',
  'entity_attributes',
  'pagamento',
  NULL,
  true,
  jsonb_build_object(
    'submitMode', 'none',
    'interaction', 'modal_create_edit',
    'includeSingleFields', false,
    'includeMultiGroups', true,
    'groupCodes', jsonb_build_array('pagamento'),
    'sectionOrder', jsonb_build_array('pagamento'),
    'groups', jsonb_build_object(
      'pagamento', jsonb_build_object(
        'mode', 'card_collection',
        'interaction', 'modal_create_edit',
        'submitMode', 'none',
        'style', jsonb_build_object('variant', 'inline'),
        'labels', jsonb_build_object('singular', 'Pagamento', 'plural', 'Pagamentos'),
        'card', jsonb_build_object(
          'summary', jsonb_build_array(
            jsonb_build_object('campo', 'forma_pagamento'),
            jsonb_build_object('campo', 'valor_pagamento', 'label', 'Valor'),
            jsonb_build_object('campo', 'parcelas', 'suffix', 'x')
          ),
          'badges', jsonb_build_array(
            jsonb_build_object('campo', 'sinal', 'valor', 'true', 'label', 'Sinal', 'variant', 'secondary'),
            jsonb_build_object('campo', 'validado', 'valor', 'true', 'label', 'Validado', 'variant', 'success'),
            jsonb_build_object('campo', 'pago', 'valor', 'true', 'label', 'Pago', 'variant', 'outline')
          ),
          'actions', jsonb_build_array(
            jsonb_build_object('tipo', 'add', 'label', 'Adicionar pagamento'),
            jsonb_build_object('tipo', 'upload', 'campo', 'link_comprovante', 'label', 'Anexar comprovante'),
            jsonb_build_object('tipo', 'delete', 'label', 'Excluir pagamento')
          )
        ),
        'blocks', jsonb_build_array(
          jsonb_build_object(
            'type', 'list',
            'itemName', 'pagamento',
            'style', 'inline',
            'emptyLabel', 'Nenhum pagamento cadastrado.',
            'itemLayout', jsonb_build_object(
              'type', 'card',
              'style', 'inline',
              'children', jsonb_build_array(
                jsonb_build_object('type', 'field', 'campo', 'forma_pagamento'),
                jsonb_build_object('type', 'field', 'campo', 'valor_pagamento', 'label', 'Valor'),
                jsonb_build_object('type', 'field', 'campo', 'parcelas', 'label', 'Parcelas', 'suffix', 'x'),
                jsonb_build_object('type', 'button', 'label', 'Anexar comprovante', 'action', jsonb_build_object('type', 'upload:link_comprovante', 'variant', 'outline'))
              )
            )
          )
        ),
        'modal', jsonb_build_object(
          'mode', 'form',
          'fields', 'all_visible'
        )
      )
    )
  )
)
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  entity_type = EXCLUDED.entity_type,
  data_source_type = EXCLUDED.data_source_type,
  field_metadata_source_type = EXCLUDED.field_metadata_source_type,
  field_metadata_entity_type = EXCLUDED.field_metadata_entity_type,
  field_metadata_status_id = EXCLUDED.field_metadata_status_id,
  ativo = EXCLUDED.ativo,
  config = EXCLUDED.config,
  updated_at = now();

UPDATE analytics.entidade_atributo
SET permissao_ver = 'pagamento.validar',
    permissao_editar = 'pagamento.validar'
WHERE entidade_tipo = 'pagamento'
  AND code IN ('pago', 'validado');