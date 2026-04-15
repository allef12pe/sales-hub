

# Módulo Vendas — Nova seção na sidebar + página completa

## Resumo
Criar o módulo "Vendas" com uma página inspirada na de Reuniões, usando dados de `wons_novo`, `wons_status`, `wons_pagamento`, `leads_formulario`, `usuarios` e `produto`. Inclui listagem cards/kanban, filtros dinâmicos, tabs por status, e formulário "Nova Venda" com suporte a múltiplas formas de pagamento.

## Banco de Dados (4 migrações)

### 1. RPCs `get_wons_list` e `get_wons_kanban`
Criar duas RPCs SECURITY DEFINER no schema `public`, seguindo o padrão exato de `get_reunioes_list` e `get_reunioes_kanban`, mas consultando:
- `analytics.wons_novo w` (em vez de `reuniao_novo r`)
- `analytics.wons_status ws` (em vez de `reuniao_status`)
- `analytics.leads_formulario lf` (JOIN em `w.lead_id`)
- `analytics.usuarios` para closer e sdr
- `analytics.produto p ON p.id = w.produto_id`
- Retorno: `id, lead_id, lead_number, lead_nome, lead_empresa, closer_id, closer_nome, sdr_id, sdr_nome, data_won, status_id, status_nome, produto_nome, valor, cashback, total_count`
- Usa `build_dynamic_where('won', ...)` para filtros dinâmicos
- `WHERE w.deletado IS NOT TRUE`

### 2. RPC `get_wons_statuses`
Igual a `get_reuniao_statuses` mas consultando `analytics.wons_status`:
```sql
RETURN QUERY SELECT ws.id, ws.nome::text AS label, ws.ordem 
FROM analytics.wons_status ws WHERE ws.deletado IS NOT TRUE AND ws.ativo = true ORDER BY ws.ordem;
```

### 3. RPC `insert_won_novo`
Nova RPC para inserir venda + pagamentos:
- Parâmetros: `p_lead_id bigint, p_lead_number bigint, p_produto_id bigint, p_valor numeric, p_pagamentos jsonb` (array de `{forma_pagamento, valor, parcelas, sinal, link_gerado}`)
- Insere em `wons_novo`, obtém `won_id`
- Loop nos pagamentos e insere cada um em `wons_pagamento`
- Retorna `won_id`

### 4. Configurar `entidade_tipo` e `entidade_atributo` para filtros
- Atualizar `entidade_tipo` onde `code = 'wons'`: setar `source_relation = 'analytics.wons_novo e'`
- Ou criar novo entry `code = 'won'` apontando para `wons_novo`
- Inserir `entidade_atributo` com `entidade_tipo = 'won'`:
  - `lead_nome` (text, `lf.nome`)
  - `lead_empresa` (text, `lf.empresa`)
  - `closer_id` (enum, `w.closer_id`)
  - `sdr_id` (enum, `w.sdr_id`)
  - `data_won` (timestamptz, `w.data_won`)
  - `valor` (numeric, `w.valor`)
  - `produto_id` (enum, `w.produto_id`)

### 5. RPC `get_produtos`
Retorna lista de produtos ativos:
```sql
RETURN QUERY SELECT p.id, p.nome, p.valor_base FROM analytics.produto p 
WHERE p.deletado IS NOT TRUE AND p.ativo = true ORDER BY p.nome;
```

## Frontend (novos arquivos)

### 1. `src/pages/Vendas.tsx`
- Cópia funcional de `Reunioes.tsx`
- Título "Vendas", subtítulo "Gerencie e acompanhe todas as vendas"
- Botão "Nova Venda" em vez de "Nova Reunião"
- Tabs com status de `wons_status` (via `useWonStatuses`)
- Filtros dinâmicos com `entidadeTipo="won"`
- Cards via `useWonsPaginated`
- Kanban via `VendasKanbanView`

### 2. `src/hooks/useWonsPaginated.ts`
- Hook seguindo padrão de `useReunioesPaginated`, chamando RPC `get_wons_list`

### 3. `src/hooks/useWonsKanban.ts`
- Hook seguindo padrão de `useReunioesKanban`, chamando RPC `get_wons_kanban`

### 4. `src/hooks/useAdminCrud.ts`
- Adicionar `useWonStatuses()` chamando `get_wons_statuses`
- Adicionar `useProdutos()` chamando `get_produtos`

### 5. `src/components/vendas/VendaCard.tsx`
- Mesmo estilo de `ReuniaoCard` mas mostrando: lead_nome, lead_empresa, closer_nome, sdr_nome, data_won, status_nome, produto_nome, valor

### 6. `src/components/vendas/VendasKanbanView.tsx`
- Cópia de `ReunioesKanbanView` adaptada para wons, usando `useWonsKanban`

### 7. `src/components/vendas/VendaDetailModal.tsx`
- Modal de detalhes da venda (similar ao `ReuniaoDetailModal`)

### 8. `src/components/vendas/CriarVendaModal.tsx`
- **Lead**: Popover+Command com busca (mesmo padrão do `CriarReuniaoModal`)
- **Produto**: Select com produtos da tabela `produto`
- **Valor total**: Input numérico
- **Formas de pagamento**: Array dinâmico, botão "Adicionar pagamento"
  - Cada item: forma (boleto/cartão), valor, parcelas (se cartão), sinal (sim/não), gerar link (sim/não → salva "pendente" ou "nao solicitado" em `link_gerado`)
- Submete via RPC `insert_won_novo`

### 9. Rotas e Sidebar
- **`src/App.tsx`**: Adicionar `<Route path="/vendas" element={<Vendas />} />`
- **`src/components/AppSidebar.tsx`**:
  - Adicionar flag `isVendasActive = p.startsWith("/vendas")`
  - Incluir na negação do Home
  - Adicionar ícone (DollarSign ou ShoppingBag) abaixo de "Reunião Realizada" no IconRail
  - Adicionar no MobileNav
  - `onSectionClick("vendas")` navega para `/vendas`

## Total estimado: ~5 migrações SQL + ~9 arquivos frontend novos/editados

