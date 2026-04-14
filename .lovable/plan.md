# Plano: Lead Profile Subview

## Resumo

Substituir o modal de detalhes do lead por uma subview completa (inline na página), inspirada no layout do Nutshell (imagens de referencia). A subview terá um bloco superior com informacoes principais e um grid 4 colunas abaixo com painel de informacoes a direita e area de conteudo a esquerda.

## Estrutura da Subview

```text
┌─────────────────────────────────────────────────────┐
│ HEADER (sticky quando bloco superior sai da tela)   │
│ ← Voltar | Nome | Valor | Assignee | Botões Ação    │
├─────────────────────────────────────────────────────┤
│ BLOCO SUPERIOR                                      │
│ Nome, Valor, Assignee, Status, Tags, Criado por,    │
│ Criado em, Etapas do Lead (barra de progresso)      │
├───────────────────────────────┬─────────────────────┤
│ COLUNA ESQUERDA (col-span-3) │ COLUNA DIREITA (1)   │
│ overflow-y-auto              │ overflow-y-auto      │
│                              │                      │
│ • Botões de ação (WhatsApp,  │ ▼ Contato            │
│   Nutshell, Agendar reunião) │   Empresa, Email,    │
│                              │   Telefone + WA      │
│ ▼ Tarefas da Etapa           │                      │
│   (placeholder futuro)       │ ▼ Interesses         │
│                              │   Produtos da tabela │
│ ▼ Atividades                 │   lead_interesses    │
│   Cards de reuniões do lead  │                      │
│   (ReuniaoCard reutilizado)  │ ▼ Origem             │
|                              │   Source, Campanha   │
│ ▼ Qualificação               |                      │
│   (placeholder futuro)       │ ▼ Perfil             │
│                              │   Faturamento,       │
|  ▼ Linha do Tempo            │   Possui 100k?       |
│   (placeholder futuro)       │                      │
└──────────────────────────────┴──────────────────────┘
```

## Alterações

### 1. Nova RPC SQL: `get_lead_detail`

Busca dados completos de um lead pelo ID:

- Dados de `analytics.leads_formulario` (nome, email, telefone, empresa, faturamento, source, campaign, etc.)
- Nome do assignee, SDR, closer e creator via JOIN com `analytics.usuarios`
- Status via JOIN com `analytics.lead_status`
- Tags via subquery em `analytics.lead_tags`
- Interesses via subquery em `analytics.lead_interesses` + JOIN `analytics.produto`
- Controle de acesso (mesma logica de visibilidade existente)

### 2. Nova RPC SQL: `get_reunioes_by_lead`

Busca reuniões vinculadas a um lead (para a seção Atividades):

- Dados de `analytics.reuniao_novo WHERE lead_id = p_lead_id`
- JOINs com status, tipo, closer, SDR
- Retorna no formato compativel com `PaginatedReuniao` para reutilizar `ReuniaoCard`

### 3. Novo hook: `useLeadDetail`

- `src/hooks/useLeadDetail.ts`
- Chama `get_lead_detail` por ID
- Retorna dados completos do lead + tags + interesses

### 4. Novo hook: `useReunioesDoLead`

- `src/hooks/useReunioesDoLead.ts`
- Chama `get_reunioes_by_lead` por lead_id

### 5. Novo componente: `LeadProfileView`

- `src/components/leads/LeadProfileView.tsx`
- Subview completa com:
  - Bloco superior com nome, valor (produto mais recente de lead_interesses), responsável (assignee), status select(podendo editar status do lead), tags(com botao de + para adicionar nova tag), criado por(creator), criado em (created_at), barra de etapas
  - Sticky header que aparece ao scrollar (com nome, valor, assignee, botões de ação)
  - Grid 4 colunas:
    - Esquerda (col-span-3): botões ação, seções retráteis (Collapsible) para Tarefas (placeholder), Atividades (ReuniaoCard), Linha do Tempo (placeholder)
    - Direita (col-span-1): seções retráteis para Contato, Interesses, Origem, Qualificação

### 6. Atualizar `Leads.tsx`

- Substituir `LeadDetailModal` por `LeadProfileView` inline
- Quando `selectedLead` existe, esconder a lista/kanban e mostrar a subview
- Botão voltar retorna à lista

### 7. Remover `LeadDetailModal.tsx`

- Não será mais utilizado

## Detalhes Técnicos

**Tabelas envolvidas:**

- `analytics.leads_formulario` — dados base do lead (inclui `assignee_id`, `creator_id`, `status_id`)
- `analytics.lead_tags` — tags do lead (`lead_id`, `tag`)
- `analytics.lead_interesses` — produtos de interesse (`lead_id`, `produto_id`, `etapa`)
- `analytics.produto` — nome e valor base do produto
- `analytics.lead_etapas` — definição das etapas (nome, ordem)
- `analytics.lead_status` — nome do status
- `analytics.reuniao_novo` — reuniões vinculadas ao lead

**Seções retráteis:** Usarão `Collapsible` do Radix (já disponível em `src/components/ui/collapsible.tsx`)

**Sticky header:** Detectado via `IntersectionObserver` no bloco superior; quando sai da tela, header sticky aparece com resumo + botões

**Arquivos criados/modificados:**

- Migração SQL (2 RPCs)
- `src/hooks/useLeadDetail.ts` (novo)
- `src/hooks/useReunioesDoLead.ts` (novo)
- `src/components/leads/LeadProfileView.tsx` (novo)
- `src/pages/Leads.tsx` (modificado)
- `src/components/leads/LeadDetailModal.tsx` (removido)