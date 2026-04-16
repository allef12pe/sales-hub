
-- 1. Add column to wons_novo
ALTER TABLE analytics.wons_novo ADD COLUMN IF NOT EXISTS fechou_na_chamada boolean NOT NULL DEFAULT false;

-- 2. Storage bucket for payment receipts
INSERT INTO storage.buckets (id, name, public) VALUES ('comprovantes', 'comprovantes', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload comprovantes"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'comprovantes');

CREATE POLICY "Authenticated users can update comprovantes"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'comprovantes');

CREATE POLICY "Public can view comprovantes"
ON storage.objects FOR SELECT
USING (bucket_id = 'comprovantes');

-- 3. get_won_detail
CREATE OR REPLACE FUNCTION public.get_won_detail(p_won_id bigint)
RETURNS TABLE(
  id bigint,
  lead_id bigint,
  lead_number bigint,
  lead_nome text,
  lead_empresa text,
  closer_id bigint,
  closer_nome text,
  sdr_id bigint,
  sdr_nome text,
  creator_id bigint,
  creator_nome text,
  data_won timestamptz,
  created_at timestamptz,
  status_id bigint,
  status_nome text,
  status_ordem integer,
  produto_id bigint,
  produto_nome text,
  valor numeric,
  cashback numeric,
  fechou_na_chamada boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
  SELECT
    w.id::bigint,
    w.lead_id::bigint,
    lf."leadNumber"::bigint AS lead_number,
    lf.nome::text AS lead_nome,
    lf.empresa::text AS lead_empresa,
    w.closer_id::bigint,
    uc.nome::text AS closer_nome,
    w.sdr_id::bigint,
    us.nome::text AS sdr_nome,
    w.creator_id::bigint,
    ucr.nome::text AS creator_nome,
    w.data_won,
    w.created_at,
    w.status_id::bigint,
    ws.nome::text AS status_nome,
    ws.ordem::integer AS status_ordem,
    w.produto_id::bigint,
    p.nome::text AS produto_nome,
    w.valor,
    w.cashback,
    w.fechou_na_chamada
  FROM analytics.wons_novo w
  LEFT JOIN analytics.leads_formulario lf ON lf.id = w.lead_id
  LEFT JOIN analytics.usuarios uc ON uc.id = w.closer_id
  LEFT JOIN analytics.usuarios us ON us.id = w.sdr_id
  LEFT JOIN analytics.usuarios ucr ON ucr.id = w.creator_id
  LEFT JOIN analytics.wons_status ws ON ws.id = w.status_id
  LEFT JOIN analytics.produto p ON p.id = w.produto_id
  WHERE w.id = p_won_id AND w.deletado IS NOT TRUE;
END;
$$;

-- 4. get_won_pagamentos
CREATE OR REPLACE FUNCTION public.get_won_pagamentos(p_won_id bigint)
RETURNS TABLE(
  id bigint,
  won_id bigint,
  forma_pagamento text,
  valor numeric,
  parcelas integer,
  sinal boolean,
  link_gerado text,
  pago boolean,
  validado boolean,
  comprovante_url text,
  deletado boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
  SELECT
    wp.id::bigint,
    wp.won_id::bigint,
    wp.forma_pagamento::text,
    wp.valor,
    wp.parcelas::integer,
    wp.sinal,
    wp.link_gerado::text,
    wp.pago,
    wp.validado,
    wp.comprovante_url::text,
    COALESCE(wp.deletado, false) AS deletado,
    wp.created_at
  FROM analytics.wons_pagamento wp
  WHERE wp.won_id = p_won_id
  ORDER BY COALESCE(wp.deletado, false) ASC, wp.created_at ASC;
END;
$$;

-- 5. get_won_cliente
CREATE OR REPLACE FUNCTION public.get_won_cliente(p_won_id bigint)
RETURNS TABLE(
  id bigint,
  lead_id bigint,
  nome_completo text,
  cpf text,
  cnpj text,
  email text,
  telefone text,
  endereco text,
  cidade text,
  estado text,
  cep text,
  empresa text,
  cargo_empresa text,
  projeto text,
  sexo text,
  data_nascimento text,
  tem_radar boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lead_id bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  SELECT w.lead_id INTO v_lead_id FROM analytics.wons_novo w WHERE w.id = p_won_id AND w.deletado IS NOT TRUE;
  RETURN QUERY
  SELECT
    c.id::bigint,
    c.lead_id::bigint,
    c.nome_completo::text,
    c.cpf::text,
    c.cnpj::text,
    c.email::text,
    c.telefone::text,
    c.endereco::text,
    c.cidade::text,
    c.estado::text,
    c.cep::text,
    c.empresa::text,
    c.cargo_empresa::text,
    c.projeto::text,
    c.sexo::text,
    c.data_nascimento::text,
    c.tem_radar
  FROM analytics.cliente c
  WHERE c.lead_id = v_lead_id AND c.deletado IS NOT TRUE;
END;
$$;

-- 6. get_won_lead_perfil
CREATE OR REPLACE FUNCTION public.get_won_lead_perfil(p_won_id bigint)
RETURNS TABLE(
  id bigint,
  lead_id bigint,
  personalidade text,
  comunicacao text,
  motivacao text,
  gatilhos text,
  duvidas text,
  objecoes text,
  pontos_conexao text,
  concorrentes text,
  expectativas text,
  ja_importou text,
  pesquisou_servicos text,
  cargo_empresa text,
  valor_investimento text,
  ramo_atuacao text,
  perfil_negocio text,
  bant_budget text,
  bant_authority text,
  bant_need text,
  bant_timing text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lead_id bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  SELECT w.lead_id INTO v_lead_id FROM analytics.wons_novo w WHERE w.id = p_won_id AND w.deletado IS NOT TRUE;
  RETURN QUERY
  SELECT
    lp.id::bigint,
    lp.lead_id::bigint,
    lp.personalidade::text,
    lp.comunicacao::text,
    lp.motivacao::text,
    lp.gatilhos::text,
    lp.duvidas::text,
    lp.objecoes::text,
    lp.pontos_conexao::text,
    lp.concorrentes::text,
    lp.expectativas::text,
    lp.ja_importou::text,
    lp.pesquisou_servicos::text,
    lp.cargo_empresa::text,
    lp.valor_investimento::text,
    lp.ramo_atuacao::text,
    lp.perfil_negocio::text,
    lp.bant_budget::text,
    lp.bant_authority::text,
    lp.bant_need::text,
    lp.bant_timing::text
  FROM analytics.lead_perfil lp
  WHERE lp.lead_id = v_lead_id AND lp.deletado IS NOT TRUE;
END;
$$;

-- 7. update_won_field
CREATE OR REPLACE FUNCTION public.update_won_field(p_won_id bigint, p_field text, p_value text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_allowed_fields text[] := ARRAY['valor', 'cashback', 'produto_id', 'closer_id', 'sdr_id', 'fechou_na_chamada', 'data_won'];
BEGIN
  PERFORM auth_check_autenticacao();
  IF NOT (p_field = ANY(v_allowed_fields)) THEN
    RAISE EXCEPTION 'Campo não permitido: %', p_field;
  END IF;
  EXECUTE format('UPDATE analytics.wons_novo SET %I = $1, updated_at = now() WHERE id = $2 AND deletado IS NOT TRUE', p_field)
  USING p_value, p_won_id;
END;
$$;

-- 8. update_won_status
CREATE OR REPLACE FUNCTION public.update_won_status(p_won_id bigint, p_status_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  UPDATE analytics.wons_novo SET status_id = p_status_id, updated_at = now()
  WHERE id = p_won_id AND deletado IS NOT TRUE;
END;
$$;

-- 9. cancel_won
CREATE OR REPLACE FUNCTION public.cancel_won(p_won_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  UPDATE analytics.wons_novo SET deletado = true, updated_at = now()
  WHERE id = p_won_id;
END;
$$;

-- 10. soft_delete_pagamento
CREATE OR REPLACE FUNCTION public.soft_delete_pagamento(p_pagamento_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  UPDATE analytics.wons_pagamento SET deletado = true
  WHERE id = p_pagamento_id;
END;
$$;
