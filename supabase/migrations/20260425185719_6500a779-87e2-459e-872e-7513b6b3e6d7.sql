INSERT INTO public.dynamic_ui_layout (
  code, label, entity_type, data_source_type,
  field_metadata_source_type, field_metadata_entity_type, field_metadata_status_id,
  config, ativo
) VALUES (
  'won_pagamento_default',
  'Pagamentos (apresentação padrão)',
  'won',
  'etapa_dados',
  'none',
  NULL,
  NULL,
  '{
    "includeSingleFields": true,
    "includeMultiGroups": true,
    "groups": {
      "pagamento": {
        "mode": "card_collection",
        "interaction": "modal_create_edit",
        "submitMode": "none",
        "style": { "variant": "inline" },
        "labels": { "singular": "Pagamento", "plural": "Pagamentos" },
        "modal": { "mode": "form", "fields": "all_visible" },
        "card": {
          "summary": [
            { "campo": "forma_pagamento" },
            { "campo": "valor_pagamento", "label": "Valor" },
            { "campo": "parcelas", "suffix": "x" }
          ],
          "badges": [
            { "campo": "sinal", "valor": "true", "label": "Sinal", "variant": "secondary" },
            { "campo": "validado", "valor": "true", "label": "Validado", "variant": "success" },
            { "campo": "pago", "valor": "true", "label": "Pago", "variant": "outline" }
          ],
          "actions": [
            { "tipo": "add", "label": "Adicionar pagamento" },
            { "tipo": "upload", "campo": "link_comprovante", "label": "Anexar comprovante" },
            { "tipo": "delete", "label": "Excluir pagamento" }
          ]
        }
      }
    }
  }'::jsonb,
  true
)
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  entity_type = EXCLUDED.entity_type,
  data_source_type = EXCLUDED.data_source_type,
  field_metadata_source_type = EXCLUDED.field_metadata_source_type,
  field_metadata_entity_type = EXCLUDED.field_metadata_entity_type,
  field_metadata_status_id = EXCLUDED.field_metadata_status_id,
  config = EXCLUDED.config,
  ativo = true,
  updated_at = now();