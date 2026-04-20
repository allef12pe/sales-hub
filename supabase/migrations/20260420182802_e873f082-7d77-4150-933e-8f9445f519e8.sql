
-- Hide link_pagamento field when creating new payment record
UPDATE analytics.entidade_atributo
SET render_config = COALESCE(render_config, '{}'::jsonb) || '{"hide_on_create": true}'::jsonb
WHERE entidade_tipo = 'pagamento' AND code = 'link_pagamento';
