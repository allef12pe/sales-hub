

# Resolução Cross-Entidade no Formulário Dinâmico

## Problema
A RPC `get_etapa_dados` só busca dados da tabela principal da entidade (ex: `wons_novo` para won). Não resolve dados de tabelas relacionadas como `lead_perfil`, `cliente`, ou `wons_pagamento`. O admin precisa poder exigir campos dessas tabelas como pré-requisito para avançar no funil.

## Diagnóstico

### Estrutura atual
- `entidade_atributo` tem `entidade_tipo` = `lead`, `reuniao`, `won`
- `sql_expression` usa aliases fixos: `lf.` (leads_formulario), `r.` (reuniao_novo), `w.` (wons_novo)
- A RPC `get_etapa_dados` só faz query na tabela principal, ignorando atributos de outras entidades
- A RPC `save_etapa_dados` também só opera na tabela principal

### Tabelas relacionadas que precisam ser suportadas
| Tabela | Relação | Campos relevantes |
|--------|---------|-------------------|
| `lead_perfil` | `lead_perfil.lead_id → leads_formulario.id` | budget, authority, need, timing, personalidade, comunicacao, motivacao, valor_investimento, ramo_atuacao, etc. |
| `cliente` | `cliente.lead_id → leads_formulario.id` | cnpj, cpf, endereco, cidade, estado, cep, nome_completo, empresa, telefone, link_grupo_wpp, etc. |
| `wons_pagamento` | `wons_pagamento.won_id → wons_novo.id` | link_comprovante, validado, pago, link_pagamento, forma_pagamento, valor, etc. |

## Solução proposta: Novos `entidade_tipo` na tabela `entidade_atributo`

Adicionar 3 novos tipos de entidade: `lead_perfil`, `cliente`, `pagamento`. Cada um com seus atributos registrados em `entidade_atributo` com `sql_expression` usando alias próprio.

Essa abordagem é melhor que uma tabela de mapeamento separada porque:
- Reutiliza a infraestrutura existente de `entidade_atributo` e `entidade_atributo_opcao`
- O admin já vê os atributos agrupados por `entidade_tipo` no modal
- A resolução de JOINs fica centralizada na RPC (são relações fixas e estruturais)

## Implementação

### 1. Migração SQL

**Inserir atributos das novas entidades:**
```sql
-- lead_perfil (alias: lp)
INSERT INTO analytics.entidade_atributo (entidade_tipo, code, label, dado_tipo, sql_expression, segmentavel, filtravel, organizavel, ativo)
VALUES
  ('lead_perfil', 'budget', 'Budget (BANT)', 'boolean', 'lp.budget', false, false, false, true),
  ('lead_perfil', 'authority', 'Authority (BANT)', 'boolean', 'lp.authority', false, false, false, true),
  ('lead_perfil', 'need', 'Need (BANT)', 'boolean', 'lp.need', false, false, false, true),
  ('lead_perfil', 'timing', 'Timing (BANT)', 'boolean', 'lp.timing', false, false, false, true),
  ('lead_perfil', 'observacao', 'Observação', 'text', 'lp.observacao', false, false, false, true),
  ('lead_perfil', 'personalidade', 'Personalidade', 'text', 'lp.personalidade', false, false, false, true),
  ('lead_perfil', 'valor_investimento', 'Valor Investimento', 'numeric', 'lp.valor_investimento', false, false, false, true),
  ('lead_perfil', 'ramo_atuacao', 'Ramo de Atuação', 'text', 'lp.ramo_atuacao', false, false, false, true),
  -- ... demais campos relevantes

-- cliente (alias: cl)
  ('cliente', 'cnpj', 'CNPJ', 'text', 'cl.cnpj', false, false, false, true),
  ('cliente', 'cpf', 'CPF', 'text', 'cl.cpf', false, false, false, true),
  ('cliente', 'endereco', 'Endereço', 'text', 'cl.endereco', false, false, false, true),
  ('cliente', 'cidade', 'Cidade', 'text', 'cl.cidade', false, false, false, true),
  ('cliente', 'estado', 'Estado', 'text', 'cl.estado', false, false, false, true),
  ('cliente', 'cep', 'CEP', 'text', 'cl.cep', false, false, false, true),
  ('cliente', 'nome_completo', 'Nome Completo', 'text', 'cl.nome_completo', false, false, false, true),
  ('cliente', 'link_grupo_wpp', 'Link Grupo WhatsApp', 'text', 'cl.link_grupo_wpp', false, false, false, true),
  -- ... demais campos relevantes

-- pagamento (alias: pg)
  ('pagamento', 'link_comprovante', 'Link Comprovante', 'text', 'pg.link_comprovante', false, false, false, true),
  ('pagamento', 'validado', 'Validado', 'boolean', 'pg.validado', false, false, false, true),
  ('pagamento', 'pago', 'Pago', 'boolean', 'pg.pago', false, false, false, true),
  ('pagamento', 'link_pagamento', 'Link Pagamento', 'text', 'pg.link_pagamento', false, false, false, true),
  ('pagamento', 'forma_pagamento', 'Forma Pagamento', 'text', 'pg.forma_pagamento', false, false, false, true),
  ('pagamento', 'valor_pagamento', 'Valor Pagamento', 'numeric', 'pg.valor', false, false, false, true);
```

**Atualizar RPCs com resolução cross-entidade:**

A RPC `get_etapa_dados` será reescrita para resolver a tabela correta com base no `entidade_tipo` do atributo vs. a entidade sendo consultada:

```text
Mapeamento de JOINs (hardcoded na RPC):

Consultando entidade "won" (id = p_entity_id):
  won         → SELECT FROM wons_novo WHERE id = p_entity_id
  lead        → SELECT FROM leads_formulario WHERE id = (SELECT lead_id FROM wons_novo WHERE id = p_entity_id)
  lead_perfil → SELECT FROM lead_perfil WHERE lead_id = (SELECT lead_id FROM wons_novo WHERE id = p_entity_id)
  cliente     → SELECT FROM cliente WHERE lead_id = (SELECT lead_id FROM wons_novo WHERE id = p_entity_id)
  pagamento   → SELECT FROM wons_pagamento WHERE won_id = p_entity_id (último registro)

Consultando entidade "reuniao":
  reuniao     → SELECT FROM reuniao_novo WHERE id = p_entity_id
  lead        → SELECT FROM leads_formulario WHERE id = (SELECT lead_id FROM reuniao_novo WHERE id = p_entity_id)
  lead_perfil → SELECT FROM lead_perfil WHERE lead_id = (SELECT lead_id FROM reuniao_novo WHERE id = p_entity_id)

Consultando entidade "lead":
  lead        → SELECT FROM leads_formulario WHERE id = p_entity_id
  lead_perfil → SELECT FROM lead_perfil WHERE lead_id = p_entity_id
  cliente     → SELECT FROM cliente WHERE lead_id = p_entity_id
```

A RPC `save_etapa_dados` também será atualizada para gravar na tabela correta. Atributos de `lead_perfil` gravam em `lead_perfil`, de `cliente` em `cliente`, etc.

A RPC `get_status_formulario` precisa retornar o `entidade_tipo` do atributo (a entidade de origem) para o frontend saber agrupar e para a RPC de leitura/escrita saber qual tabela resolver. Será adicionado `ea.entidade_tipo AS entidade_origem` no retorno.

### 2. Frontend

**`useStatusFormulario.ts`** — Atualizar `useMultiEntidadeAtributos` para incluir os novos tipos (`lead_perfil`, `cliente`, `pagamento`) conforme a entidade sendo configurada.

**`AdminFunil.tsx`** — O `StatusEditModal` já recebe `relatedEntityTypes`. Basta ajustar:
- Won status → `['won', 'lead', 'lead_perfil', 'cliente', 'pagamento']`
- Reunião status → `['reuniao', 'lead', 'lead_perfil']`
- Lead status → `['lead', 'lead_perfil', 'cliente']`

**`DynamicFormBuilder.tsx`** — Adicionar `entidade_origem` ao tipo do campo para exibir labels agrupados (ex: "Perfil do Lead > Budget").

### 3. Labels para agrupamento no UI
```text
ENTITY_LABELS = {
  won: "Venda",
  lead: "Lead",
  lead_perfil: "Perfil do Lead",
  cliente: "Cliente",
  pagamento: "Pagamento",
  reuniao: "Reunião",
}
```

## Arquivos alterados

| Arquivo | Ação |
|---------|------|
| `supabase/migrations/xxx.sql` | INSERT atributos + DROP/CREATE das 3 RPCs |
| `src/hooks/useStatusFormulario.ts` | Adicionar interface `entidade_origem`, atualizar tipos |
| `src/pages/AdminFunil.tsx` | Atualizar `relatedEntityTypes` por tab, labels |
| `src/components/shared/DynamicFormBuilder.tsx` | Exibir agrupamento por `entidade_origem` |

