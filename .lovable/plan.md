

# Venda View — Página de detalhes completa (estilo Lead Profile)

## Resumo
Substituir o modal simples `VendaDetailModal` por uma view completa inline (como `LeadProfileView`) que abre ao clicar no card. A rota `/vendas/:vendaId` exibirá o perfil detalhado da venda com header, tabs, seções retráteis e edição inline.

## Banco de Dados

### 1. Migração: adicionar colunas e RPC de detalhe

**Adicionar coluna em `wons_novo`:**
- `fechou_na_chamada boolean NOT NULL DEFAULT false`

**Nova RPC `get_won_detail(p_won_id bigint)`** — SECURITY DEFINER, retorna dados completos:
- `wons_novo` (valor, cashback, data_won, status_id, closer_id, sdr_id, creator_id, created_at, fechou_na_chamada)
- JOIN `leads_formulario` (nome, empresa, lead_number)
- JOIN `usuarios` para closer_nome, sdr_nome, creator_nome
- JOIN `wons_status` para status_nome, ordem, proxima_etapa
- JOIN `produto` para produto_nome

**Nova RPC `get_won_pagamentos(p_won_id bigint)`** — retorna todos os pagamentos de `wons_pagamento` com `deletado IS NOT TRUE` + os cancelados (com flag)

**Nova RPC `get_won_cliente(p_won_id bigint)`** — retorna dados de `analytics.cliente` via `lead_id`

**Nova RPC `get_won_lead_perfil(p_won_id bigint)`** — retorna dados de `analytics.lead_perfil` via `lead_id`

**Nova RPC `update_won_field(p_won_id bigint, p_field text, p_value text)`** — atualiza campo individual de `wons_novo` (para edição inline genérica)

**Nova RPC `update_won_status(p_won_id bigint, p_status_id bigint)`** — mover para próxima etapa ou status específico

**Nova RPC `cancel_won(p_won_id bigint)`** — soft delete (`deletado = true`)

**Nova RPC `soft_delete_pagamento(p_pagamento_id bigint)`** — marca `deletado = true` em `wons_pagamento`

### 2. Inserir atributos de entidade
Adicionar em `entidade_atributo` os atributos faltantes para vendas, leads (perfil, interesses) e reuniões para que o modal genérico de edição consulte a tabela para saber tipo/operadores.

## Frontend

### 1. Nova rota `/vendas/:vendaId`
- Em `App.tsx`, adicionar rota `/vendas/:vendaId` apontando para `Vendas.tsx`
- `Vendas.tsx` detecta `vendaId` param e renderiza `VendaProfileView` (como `Leads.tsx` faz com `LeadProfileView`)

### 2. `src/components/vendas/VendaProfileView.tsx` (novo)
Layout inspirado em `LeadProfileView`:

**HEADER (topo fixo com sticky):**
- Título: `Venda de {lead_nome} #{won_id}`
- Valor (badge), Cashback
- Assistência (sdr_nome), Closer (closer_nome)
- Lead (link para `/leads/:leadNumber`)
- Data da venda, Criado por, Criado em
- Status (badge/select)
- Botões: "Próxima Etapa" (usa `proxima_etapa` do status), "Cancelar Venda" (confirma com AlertDialog)
- Chevron steps com os `wons_status` ordenados

**GRID (col-span-3 esquerda + col-span-1 direita):**

**Coluna esquerda (col-span-3):**

**Tabs (Dados da etapa / Informações Gerais):**
1. **Dados da etapa** — vazio com placeholder "Em breve"
2. **Informações Gerais** — campos editáveis com ícone de edição ao lado de cada campo. Ao clicar, abre modal genérico de edição.

**Modal genérico de edição (`EditFieldModal`):**
- Recebe: `entidadeTipo`, `atributoCode`, valor atual
- Consulta `entidade_atributo` para saber o `dado_tipo` (text, numeric, boolean, enum, date)
- Renderiza input adequado (text → Input, numeric → Input number, boolean → Switch, enum → Select com opções, date → Calendar)
- Ao salvar, chama RPC `update_won_field`

**Seções retráteis (Collapsible):**

**Pagamentos:**
- Lista todos os pagamentos (forma, valor, parcelas, sinal, link_gerado, pago, validado)
- Pagamentos cancelados (deletado=true) aparecem com badge "Cancelado"
- Botão "Anexar comprovante" → upload para Supabase Storage
- Botão "Editar" se já tem comprovante
- Botão "Cancelar pagamento" → confirma e faz soft delete

**Dados da Venda:**
- `tem_radar` (do `cliente`)
- `fechou_na_chamada` (sim/não, do `wons_novo`)

**Dados de Faturamento (tabela `cliente`):**
- nome_completo, cpf, cnpj, email, telefone, endereco, cidade, estado, cep, empresa, cargo_empresa, projeto, sexo, data_nascimento

**Perfil do Cliente (tabela `lead_perfil`):**
- personalidade, comunicacao, motivacao, gatilhos, duvidas, objecoes, pontos_conexao, concorrentes, expectativas, ja_importou, pesquisou_servicos, cargo_empresa, valor_investimento, ramo_atuacao, perfil_negocio, BANT (budget/authority/need/timing)

### 3. Hooks novos
- `useWonDetail(wonId)` — chama `get_won_detail`
- `useWonPagamentos(wonId)` — chama `get_won_pagamentos`
- `useWonCliente(wonId)` — chama `get_won_cliente`
- `useWonLeadPerfil(wonId)` — chama `get_won_lead_perfil`

### 4. Atualizar navegação
- `VendaCard.onDetail` navega para `/vendas/${venda.id}` em vez de abrir modal
- `AppSidebar` — flag `isVendasActive` já cobre `/vendas/:id`

### 5. Storage bucket
- Criar bucket `comprovantes` (público) para upload de comprovantes de pagamento

## Arquivos
- 1 migração SQL (colunas + ~7 RPCs + entidade_atributo inserts + bucket)
- `src/components/vendas/VendaProfileView.tsx` (novo, ~500 linhas)
- `src/components/vendas/EditFieldModal.tsx` (novo, modal genérico)
- `src/hooks/useWonDetail.ts` (novo)
- `src/hooks/useWonPagamentos.ts` (novo)
- `src/hooks/useWonCliente.ts` (novo)
- `src/hooks/useWonLeadPerfil.ts` (novo)
- `src/pages/Vendas.tsx` (editar — adicionar detecção de param + profile view)
- `src/App.tsx` (editar — adicionar rota `/vendas/:vendaId`)

