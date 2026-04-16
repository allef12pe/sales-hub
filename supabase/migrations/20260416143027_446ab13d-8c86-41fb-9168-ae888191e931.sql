
-- =============================================
-- 0. Register new entity types
-- =============================================
INSERT INTO analytics.entidade_tipo (code, nome, descricao, source_relation, source_pk_sql, ativo)
VALUES
  ('lead_perfil', 'Perfil do Lead', 'Dados do perfil do lead (BANT, personalidade, etc.)', 'analytics.lead_perfil lp', 'lp.id', true),
  ('cliente', 'Cliente', 'Dados cadastrais do cliente', 'analytics.cliente cl', 'cl.id', true),
  ('pagamento', 'Pagamento', 'Dados de pagamentos da venda', 'analytics.wons_pagamento pg', 'pg.id', true);

-- =============================================
-- 1. Insert new entity attributes
-- =============================================

-- lead_perfil attributes
INSERT INTO analytics.entidade_atributo (entidade_tipo, code, label, dado_tipo, sql_expression, segmentavel, filtravel, organizavel, ativo)
VALUES
  ('lead_perfil', 'budget', 'Budget (BANT)', 'boolean', 'lp.budget', false, false, false, true),
  ('lead_perfil', 'authority', 'Authority (BANT)', 'boolean', 'lp.authority', false, false, false, true),
  ('lead_perfil', 'need', 'Need (BANT)', 'boolean', 'lp.need', false, false, false, true),
  ('lead_perfil', 'timing', 'Timing (BANT)', 'boolean', 'lp.timing', false, false, false, true),
  ('lead_perfil', 'observacao_perfil', 'Observação (Perfil)', 'text', 'lp.observacao', false, false, false, true),
  ('lead_perfil', 'personalidade', 'Personalidade', 'text', 'lp.personalidade', false, false, false, true),
  ('lead_perfil', 'comunicacao', 'Comunicação', 'text', 'lp.comunicacao', false, false, false, true),
  ('lead_perfil', 'motivacao', 'Motivação', 'text', 'lp.motivacao', false, false, false, true),
  ('lead_perfil', 'gatilhos', 'Gatilhos', 'text', 'lp.gatilhos', false, false, false, true),
  ('lead_perfil', 'duvidas', 'Dúvidas', 'text', 'lp.duvidas', false, false, false, true),
  ('lead_perfil', 'objecoes', 'Objeções', 'text', 'lp.objecoes', false, false, false, true),
  ('lead_perfil', 'pontos_conexao', 'Pontos de Conexão', 'text', 'lp.pontos_conexao', false, false, false, true),
  ('lead_perfil', 'concorrentes', 'Concorrentes', 'text', 'lp.concorrentes', false, false, false, true),
  ('lead_perfil', 'expectativas', 'Expectativas', 'text', 'lp.expectativas', false, false, false, true),
  ('lead_perfil', 'ja_importou', 'Já Importou?', 'boolean', 'lp.ja_importou', false, false, false, true),
  ('lead_perfil', 'pesquisou_servicos', 'Pesquisou Serviços?', 'boolean', 'lp.pesquisou_servicos', false, false, false, true),
  ('lead_perfil', 'cargo_empresa_perfil', 'Cargo na Empresa (Perfil)', 'text', 'lp.cargo_empresa', false, false, false, true),
  ('lead_perfil', 'valor_investimento', 'Valor Investimento', 'numeric', 'lp.valor_investimento', false, false, false, true),
  ('lead_perfil', 'ramo_atuacao', 'Ramo de Atuação', 'text', 'lp.ramo_atuacao', false, false, false, true),
  ('lead_perfil', 'perfil_negocio', 'Perfil do Negócio', 'text', 'lp.perfil_negocio', false, false, false, true);

-- cliente attributes
INSERT INTO analytics.entidade_atributo (entidade_tipo, code, label, dado_tipo, sql_expression, segmentavel, filtravel, organizavel, ativo)
VALUES
  ('cliente', 'cnpj', 'CNPJ', 'text', 'cl.cnpj', false, false, false, true),
  ('cliente', 'cpf', 'CPF', 'text', 'cl.cpf', false, false, false, true),
  ('cliente', 'nome_completo', 'Nome Completo', 'text', 'cl.nome_completo', false, false, false, true),
  ('cliente', 'empresa_cliente', 'Empresa (Cliente)', 'text', 'cl.empresa', false, false, false, true),
  ('cliente', 'email_cliente', 'E-mail (Cliente)', 'text', 'cl.email', false, false, false, true),
  ('cliente', 'telefone_cliente', 'Telefone (Cliente)', 'text', 'cl.telefone', false, false, false, true),
  ('cliente', 'endereco', 'Endereço', 'text', 'cl.endereco', false, false, false, true),
  ('cliente', 'numero_endereco', 'Número', 'text', 'cl.numero', false, false, false, true),
  ('cliente', 'cidade', 'Cidade', 'text', 'cl.cidade', false, false, false, true),
  ('cliente', 'estado', 'Estado', 'text', 'cl.estado', false, false, false, true),
  ('cliente', 'cep', 'CEP', 'text', 'cl.cep', false, false, false, true),
  ('cliente', 'sexo', 'Sexo', 'text', 'cl.sexo', false, false, false, true),
  ('cliente', 'data_nascimento', 'Data de Nascimento', 'date', 'cl.data_nascimento', false, false, false, true),
  ('cliente', 'cargo_empresa_cliente', 'Cargo na Empresa (Cliente)', 'text', 'cl.cargo_empresa', false, false, false, true),
  ('cliente', 'projeto', 'Projeto', 'text', 'cl.projeto', false, false, false, true),
  ('cliente', 'tem_radar', 'Tem Radar?', 'boolean', 'cl.tem_radar', false, false, false, true),
  ('cliente', 'link_grupo_wpp', 'Link Grupo WhatsApp', 'text', 'cl.link_grupo_wpp', false, false, false, true),
  ('cliente', 'id_grupo_wpp', 'ID Grupo WhatsApp', 'text', 'cl.id_grupo_wpp', false, false, false, true);

-- pagamento attributes
INSERT INTO analytics.entidade_atributo (entidade_tipo, code, label, dado_tipo, sql_expression, segmentavel, filtravel, organizavel, ativo)
VALUES
  ('pagamento', 'link_comprovante', 'Link Comprovante', 'text', 'pg.link_comprovante', false, false, false, true),
  ('pagamento', 'validado', 'Validado', 'boolean', 'pg.validado', false, false, false, true),
  ('pagamento', 'pago', 'Pago', 'boolean', 'pg.pago', false, false, false, true),
  ('pagamento', 'link_pagamento', 'Link Pagamento', 'text', 'pg.link_pagamento', false, false, false, true),
  ('pagamento', 'forma_pagamento', 'Forma de Pagamento', 'text', 'pg.forma_pagamento', false, false, false, true),
  ('pagamento', 'valor_pagamento', 'Valor do Pagamento', 'numeric', 'pg.valor', false, false, false, true),
  ('pagamento', 'parcelas', 'Parcelas', 'numeric', 'pg.parcelas', false, false, false, true),
  ('pagamento', 'sinal', 'É Sinal?', 'boolean', 'pg.sinal', false, false, false, true);

-- =============================================
-- 2. Update get_status_formulario to return entidade_origem
-- =============================================
DROP FUNCTION IF EXISTS public.get_status_formulario(text, bigint);

CREATE OR REPLACE FUNCTION public.get_status_formulario(
  p_entidade_tipo TEXT,
  p_status_id BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics
AS $$
DECLARE
  v_result JSONB;
BEGIN
  PERFORM auth_check_autenticacao();

  SELECT jsonb_agg(
    jsonb_build_object(
      'entidade_atributo_id', sfc.entidade_atributo_id,
      'code', ea.code,
      'label', ea.label,
      'dado_tipo', ea.dado_tipo,
      'ordem', sfc.ordem,
      'obrigatorio', sfc.obrigatorio,
      'entidade_origem', ea.entidade_tipo,
      'opcoes', COALESCE(
        (SELECT jsonb_agg(
           jsonb_build_object('valor', eao.valor, 'label', eao.label)
           ORDER BY eao.ordem
         )
         FROM entidade_atributo_opcao eao
         WHERE eao.entidade_atributo_id = ea.id
        ), '[]'::jsonb
      )
    ) ORDER BY sfc.ordem
  )
  INTO v_result
  FROM status_formulario_campo sfc
  JOIN entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
  WHERE sfc.entidade_tipo = p_entidade_tipo
    AND sfc.status_id = p_status_id;

  RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;

-- =============================================
-- 3. Rewrite get_etapa_dados with full cross-entity resolution
-- =============================================
DROP FUNCTION IF EXISTS public.get_etapa_dados(text, bigint, bigint);

CREATE OR REPLACE FUNCTION public.get_etapa_dados(
  p_entidade_tipo TEXT,
  p_entity_id BIGINT,
  p_status_id BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics
AS $$
DECLARE
  v_result JSONB := '[]'::jsonb;
  v_campo  RECORD;
  v_valor  TEXT;
  v_col    TEXT;
  v_sql    TEXT;
  v_etapa_dados JSONB;
  v_attr_entidade TEXT;
  v_target_table TEXT;
  v_target_id    BIGINT;
  v_lead_id      BIGINT;
BEGIN
  PERFORM auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    SELECT w.lead_id INTO v_lead_id FROM analytics.wons_novo w WHERE w.id = p_entity_id AND w.deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT r.lead_id INTO v_lead_id FROM analytics.reuniao_novo r WHERE r.id = p_entity_id AND r.deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  END IF;

  FOR v_campo IN
    SELECT sfc.entidade_atributo_id, ea.code, ea.label, ea.dado_tipo, sfc.ordem, sfc.obrigatorio,
           ea.entidade_tipo AS attr_entidade_tipo,
           COALESCE(
             (SELECT jsonb_agg(jsonb_build_object('valor', o.valor, 'label', o.label) ORDER BY o.ordem)
              FROM analytics.entidade_atributo_opcao o WHERE o.entidade_atributo_id = ea.id),
             '[]'::jsonb
           ) AS opcoes
    FROM analytics.status_formulario_campo sfc
    JOIN analytics.entidade_atributo ea ON ea.id = sfc.entidade_atributo_id
    WHERE sfc.entidade_tipo = p_entidade_tipo AND sfc.status_id = p_status_id
    ORDER BY sfc.ordem
  LOOP
    v_valor := NULL;
    v_attr_entidade := v_campo.attr_entidade_tipo;
    v_col := v_campo.code;
    v_target_table := NULL;
    v_target_id := NULL;

    IF v_attr_entidade = 'won' THEN
      IF p_entidade_tipo = 'won' THEN v_target_table := 'analytics.wons_novo'; v_target_id := p_entity_id; END IF;
    ELSIF v_attr_entidade = 'lead' THEN
      v_target_table := 'analytics.leads_formulario'; v_target_id := v_lead_id;
    ELSIF v_attr_entidade = 'reuniao' THEN
      IF p_entidade_tipo = 'reuniao' THEN v_target_table := 'analytics.reuniao_novo'; v_target_id := p_entity_id;
      ELSIF p_entidade_tipo = 'won' THEN
        v_target_table := 'analytics.reuniao_novo';
        SELECT r.id INTO v_target_id FROM analytics.reuniao_novo r WHERE r.lead_id = v_lead_id AND r.deletado IS NOT TRUE ORDER BY r.created_at DESC LIMIT 1;
      END IF;
    ELSIF v_attr_entidade = 'lead_perfil' THEN
      IF v_lead_id IS NOT NULL THEN
        v_target_table := 'analytics.lead_perfil';
        SELECT lp.id INTO v_target_id FROM analytics.lead_perfil lp WHERE lp.lead_id = v_lead_id AND lp.deletado IS NOT TRUE ORDER BY lp.created_at DESC LIMIT 1;
      END IF;
    ELSIF v_attr_entidade = 'cliente' THEN
      IF v_lead_id IS NOT NULL THEN
        v_target_table := 'analytics.cliente';
        SELECT cl.id INTO v_target_id FROM analytics.cliente cl WHERE cl.lead_id = v_lead_id ORDER BY cl.created_at DESC LIMIT 1;
      END IF;
    ELSIF v_attr_entidade = 'pagamento' THEN
      IF p_entidade_tipo = 'won' THEN
        v_target_table := 'analytics.wons_pagamento';
        SELECT pg.id INTO v_target_id FROM analytics.wons_pagamento pg WHERE pg.won_id = p_entity_id AND pg.deletado IS NOT TRUE ORDER BY pg.created_at DESC LIMIT 1;
      END IF;
    END IF;

    IF v_target_table IS NOT NULL AND v_target_id IS NOT NULL THEN
      BEGIN
        v_sql := format('SELECT (%I)::text FROM %s WHERE id = $1', v_col, v_target_table);
        EXECUTE v_sql INTO v_valor USING v_target_id;
      EXCEPTION WHEN undefined_column THEN v_valor := NULL;
      END;
    END IF;

    IF v_valor IS NULL AND v_attr_entidade = p_entidade_tipo THEN
      IF p_entidade_tipo = 'won' THEN
        SELECT w.etapa_dados INTO v_etapa_dados FROM analytics.wons_novo w WHERE w.id = p_entity_id;
        IF v_etapa_dados IS NOT NULL THEN v_valor := v_etapa_dados ->> v_col; END IF;
      END IF;
    END IF;

    v_result := v_result || jsonb_build_object(
      'entidade_atributo_id', v_campo.entidade_atributo_id, 'code', v_campo.code, 'label', v_campo.label,
      'dado_tipo', v_campo.dado_tipo, 'ordem', v_campo.ordem, 'obrigatorio', v_campo.obrigatorio,
      'opcoes', v_campo.opcoes, 'valor', v_valor, 'entidade_origem', v_attr_entidade
    );
  END LOOP;

  RETURN v_result;
END;
$$;

-- =============================================
-- 4. Rewrite save_etapa_dados with cross-entity write support
-- =============================================
DROP FUNCTION IF EXISTS public.save_etapa_dados(text, bigint, jsonb);

CREATE OR REPLACE FUNCTION public.save_etapa_dados(
  p_entidade_tipo TEXT,
  p_entity_id BIGINT,
  p_dados JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = analytics
AS $$
DECLARE
  v_key TEXT; v_value TEXT; v_attr_entidade TEXT; v_col TEXT;
  v_lead_id BIGINT; v_target_table TEXT; v_target_id BIGINT;
  v_extra JSONB := '{}'::jsonb;
BEGIN
  PERFORM auth_check_autenticacao();

  IF p_entidade_tipo = 'won' THEN
    SELECT w.lead_id INTO v_lead_id FROM analytics.wons_novo w WHERE w.id = p_entity_id AND w.deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'reuniao' THEN
    SELECT r.lead_id INTO v_lead_id FROM analytics.reuniao_novo r WHERE r.id = p_entity_id AND r.deletado IS NOT TRUE;
  ELSIF p_entidade_tipo = 'lead' THEN
    v_lead_id := p_entity_id;
  END IF;

  FOR v_key, v_value IN SELECT * FROM jsonb_each_text(p_dados)
  LOOP
    SELECT ea.entidade_tipo, ea.code INTO v_attr_entidade, v_col
    FROM analytics.entidade_atributo ea WHERE ea.code = v_key LIMIT 1;

    IF v_attr_entidade IS NULL THEN v_extra := v_extra || jsonb_build_object(v_key, v_value); CONTINUE; END IF;

    v_target_table := NULL; v_target_id := NULL;

    IF v_attr_entidade = 'won' AND p_entidade_tipo = 'won' THEN
      v_target_table := 'analytics.wons_novo'; v_target_id := p_entity_id;
    ELSIF v_attr_entidade = 'lead' THEN
      v_target_table := 'analytics.leads_formulario'; v_target_id := v_lead_id;
    ELSIF v_attr_entidade = 'reuniao' THEN
      IF p_entidade_tipo = 'reuniao' THEN v_target_table := 'analytics.reuniao_novo'; v_target_id := p_entity_id;
      ELSIF p_entidade_tipo = 'won' THEN
        v_target_table := 'analytics.reuniao_novo';
        SELECT r.id INTO v_target_id FROM analytics.reuniao_novo r WHERE r.lead_id = v_lead_id AND r.deletado IS NOT TRUE ORDER BY r.created_at DESC LIMIT 1;
      END IF;
    ELSIF v_attr_entidade = 'lead_perfil' THEN
      v_target_table := 'analytics.lead_perfil';
      SELECT lp.id INTO v_target_id FROM analytics.lead_perfil lp WHERE lp.lead_id = v_lead_id AND lp.deletado IS NOT TRUE ORDER BY lp.created_at DESC LIMIT 1;
    ELSIF v_attr_entidade = 'cliente' THEN
      v_target_table := 'analytics.cliente';
      SELECT cl.id INTO v_target_id FROM analytics.cliente cl WHERE cl.lead_id = v_lead_id ORDER BY cl.created_at DESC LIMIT 1;
    ELSIF v_attr_entidade = 'pagamento' AND p_entidade_tipo = 'won' THEN
      v_target_table := 'analytics.wons_pagamento';
      SELECT pg.id INTO v_target_id FROM analytics.wons_pagamento pg WHERE pg.won_id = p_entity_id AND pg.deletado IS NOT TRUE ORDER BY pg.created_at DESC LIMIT 1;
    END IF;

    IF v_target_table IS NOT NULL AND v_target_id IS NOT NULL THEN
      BEGIN
        EXECUTE format('UPDATE %s SET %I = $1 WHERE id = $2', v_target_table, v_col) USING v_value, v_target_id;
      EXCEPTION WHEN OTHERS THEN
        IF v_attr_entidade = p_entidade_tipo THEN v_extra := v_extra || jsonb_build_object(v_key, v_value); END IF;
      END;
    ELSE
      IF v_attr_entidade = p_entidade_tipo THEN v_extra := v_extra || jsonb_build_object(v_key, v_value); END IF;
    END IF;
  END LOOP;

  IF v_extra != '{}'::jsonb AND p_entidade_tipo = 'won' THEN
    UPDATE analytics.wons_novo SET etapa_dados = COALESCE(etapa_dados, '{}'::jsonb) || v_extra, updated_at = now()
    WHERE id = p_entity_id AND deletado IS NOT TRUE;
  END IF;
END;
$$;
