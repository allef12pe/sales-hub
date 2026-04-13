# Módulo: Leads

## Tabela principal
- `analytics.leads` — dados de leads do CRM (nome, email, empresa, telefone, faturamento, campaign, source, sdr_id, closer_id, status_id, etc.)

## RPCs
- `get_leads_paginated(...)` — listagem paginada com filtros e ordenação
- `get_leads_kanban(...)` — dados para kanban por status
- `get_leads_list(...)` — listagem simples por período
- `update_lead_status_id(p_lead_id, p_status_id)` — mover lead entre status
- `get_leads_summary(...)` / `get_leads_by_date(...)` / etc. — dashboards

## Hooks
- `useLeadsPaginated()` — listagem paginada
- `useLeadsKanban()` — kanban
- `useLeadsList()` — listagem simples
- `useLeadsDashboard()` — dados de dashboard

## UI
- `src/pages/Leads.tsx` — página principal com toggle lista/kanban
- `src/components/leads/LeadsListView.tsx` — tabela paginada
- `src/components/leads/LeadsKanbanView.tsx` — kanban
- `src/components/leads/LeadDetailModal.tsx` — detalhes do lead
- `src/components/leads/DynamicFilterBuilder.tsx` — filtros dinâmicos
