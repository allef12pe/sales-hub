INSERT INTO analytics.permissoes (permissao, descricao) VALUES
  ('venda.criar', 'Criar venda'),
  ('venda.editar', 'Editar venda'),
  ('venda.deletar', 'Deletar venda'),
  ('pagamento.validar', 'Validar pagamento'),
  ('pagamento.deletar', 'Deletar pagamento')
ON CONFLICT DO NOTHING;

DROP FUNCTION IF EXISTS public.insert_won_novo(bigint, bigint, bigint, jsonb);
DROP FUNCTION IF EXISTS public.update_won_field(bigint, text, text);
DROP FUNCTION IF EXISTS public.cancel_won(bigint);
DROP FUNCTION IF EXISTS public.soft_delete_pagamento(bigint);
DROP FUNCTION IF EXISTS public.get_won_pagamentos(bigint);

CREATE OR REPLACE FUNCTION public.insert_won_novo(
  p_lead_id bigint,
  p_lead_number bigint,
  p_produto_id bigint,
  p_pagamentos jsonb
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid bigint;
  v_won_id bigint;
  v_pag jsonb;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('venda.criar', v_uid);

  INSERT INTO analytics.wons_novo (
    lead_id,
    lead_number,
    produto_id,
    closer_id,
    sdr_id,
    creator_id,
    status_id,
    cashback,
    deletado,
    data_won
  )
  VALUES (
    p_lead_id,
    p_lead_number,
    p_produto_id,
    v_uid,
    v_uid,
    v_uid,
    1,
    0,
    false,
    now() AT TIME ZONE 'America/Sao_Paulo'
  )
  RETURNING id INTO v_won_id;

  FOR v_pag IN SELECT * FROM jsonb_array_elements(COALESCE(p_pagamentos, '[]'::jsonb))
  LOOP
    INSERT INTO analytics.wons_pagamento (
      won_id,
      forma_pagamento,
      valor,
      parcelas,
      sinal,
      link_gerado,
      pago
    )
    VALUES (
      v_won_id,
      v_pag->>'forma_pagamento',
      (v_pag->>'valor')::numeric,
      COALESCE((v_pag->>'parcelas')::smallint, 1),
      COALESCE((v_pag->>'sinal')::boolean, false),
      COALESCE(v_pag->>'link_gerado', 'nao solicitado')::analytics.status_processamento,
      false
    );
  END LOOP;

  RETURN v_won_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_won_field(p_won_id bigint, p_field text, p_value text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_uid bigint;
  v_allowed_fields text[] := ARRAY['cashback', 'produto_id', 'closer_id', 'sdr_id', 'fechou_na_chamada', 'data_won'];
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('venda.editar', v_uid);

  IF NOT (p_field = ANY(v_allowed_fields)) THEN
    RAISE EXCEPTION 'Campo não permitido: %', p_field;
  END IF;

  EXECUTE format('UPDATE analytics.wons_novo SET %I = $1, updated_at = now() WHERE id = $2 AND deletado IS NOT TRUE', p_field)
  USING p_value, p_won_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cancel_won(p_won_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('venda.deletar', v_uid);

  UPDATE analytics.wons_novo
  SET deletado = true, updated_at = now()
  WHERE id = p_won_id AND deletado IS NOT TRUE;
END;
$function$;

CREATE OR REPLACE FUNCTION public.soft_delete_pagamento(p_pagamento_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('pagamento.deletar', v_uid);

  UPDATE analytics.wons_pagamento
  SET deletado = true
  WHERE id = p_pagamento_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_won_pagamentos(p_won_id bigint)
RETURNS TABLE(
  id bigint,
  won_id bigint,
  forma_pagamento text,
  valor numeric,
  parcelas smallint,
  sinal boolean,
  link_gerado text,
  pago boolean,
  validado boolean,
  validado_motivo text,
  link_comprovante text,
  deletado boolean,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_uid bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('venda.editar', v_uid);

  RETURN QUERY
  SELECT
    p.id,
    p.won_id,
    p.forma_pagamento::text,
    p.valor,
    p.parcelas,
    p.sinal,
    p.link_gerado::text,
    p.pago,
    p.validado,
    p.validado_motivo::text,
    p.link_comprovante,
    p.deletado,
    p.created_at
  FROM analytics.wons_pagamento p
  WHERE p.won_id = p_won_id
  ORDER BY p.created_at ASC, p.id ASC;
END;
$function$;