# Plano: Sistema de Permissões, Aba Reuniões, Aba Leads e Configurações

## Resumo

Construir três novas abas principais (Reuniões, Leads, Configurações) com sistema de permissões granular baseado nas tabelas `analytics.permissoes`, `analytics.usuarios_permissoes` e `analytics.segmentos` já existentes no banco.

---

## Tabelas existentes que serão utilizadas

- `analytics.permissoes` — catálogo de permissões (reuniao.marcar, lead.ver, etc.)
- `analytics.usuarios_permissoes` — vínculo usuário+permissão+segmento+time+role
- `analytics.segmentos` — regras de segmentação (MQL, etc.)
- `analytics.reuniao_novo` — reuniões com status, links, participantes
- `analytics.reuniao_status` — agendada, realizada, cancelada, noshow
- `analytics.leads_formulario` — dados dos leads
- `analytics.lead_perfil` — BANT do lead
- `analytics.agenda` / `agenda_disponibilidade` / `agenda_horarios_trabalho` — disponibilidade
- `analytics.usuarios`, `analytics.roles`, `analytics.time`, `analytics.time_membros`
- `analytics.integracoes` — credenciais para Nutshell

---

## Migrações necessárias

1. **Adicionar permissões faltantes** na tabela `analytics.permissoes`:
  - `lead.ver` (ver leads), `agenda.ver` (ver agenda que está marcando), `reuniao.ver` (ver reuniões)
  - (as demais como reuniao.marcar, reuniao.cancelar, lead.criar, etc. já existem)
2. **Adicionar coluna `bant` e `bant_status**` na tabela `analytics.reuniao_novo` (se não existem):
  - `bant jsonb DEFAULT NULL`
  - `bant_status text DEFAULT NULL` (valores: PENDENTE, SUCESSO, ERRO)

---

## Etapa 1 — Hook de Permissões (`usePermissoes`)

Criar hook `src/hooks/usePermissoes.ts` que:

- Busca as permissões do usuário logado via RPC (nova função `get_user_permissions`)
- Retorna `hasPermission(permissao: string, segmento_id?: number): boolean`
- Retorna `canView`, `canCreate`, `canEdit`, `canDelete` helpers para leads e reuniões
- Cache com React Query

RPC `get_user_permissions`:

```sql
CREATE FUNCTION analytics.get_user_permissions(p_usuario_id bigint)
RETURNS TABLE(permissao text, segmento_id bigint, escopo text, relacao_tipo text, time_id bigint, role_id bigint)
```

---

## Etapa 2 — Aba Reuniões (`/reunioes`)

### Componentes:

- `**ReunioesList**` — Lista de cards de reuniões com filtros
- `**ReuniaCard**` — Card individual com dados do lead, horário, quem marcou, agenda de quem ("para mim" se for o próprio), botões de ação rápida (Google Meet, editar, deletar com confirmação)
- `**ReuniaDetailModal**` — Modal ao clicar no card com informações completas da reunião e perfil do lead
- `**CriarReuniaoModal**` — Modal para agendar reunião

### Filtros:

- Data (range), usuários/times (se permissão permitir), status (pendente/realizada/cancelada/noshow), ordenação

### Modal Criar Reunião:

- 3 seletores:
  1. **Quem está marcando** (visível se role permitir, senão assume o próprio)
  2. **Agenda de quem** (visível se role permitir) — selecionar usuário que pode receber reunião
  3. **Horários disponíveis** (DATETIME ordenados)
- Lógica dos seletores:
  - Selecionar horário primeiro → mostra todos os usuários com `reuniao.receber` (via webhook)
  - Selecionar agenda primeiro → mostra horários disponíveis daquele usuário (via webhook)
- Botão "Sincronizar BANT" — dispara webhook configuravel
- Ao agendar → dispara webhook configurável

---

## Etapa 3 — Aba Leads (`/leads`)

### Componentes:

- `**LeadsList**` — Cards de leads filtrados por permissão do usuário (segmento)
- `**LeadCard**` — Card com dados do lead + botões de ação rápida:
  - WhatsApp (wa.me/{telefone})
  - Agendar reunião (abre CriarReuniaoModal)
  - Nutshell ([https://app.nutshell.com/lead/id/{lead_id}](https://app.nutshell.com/lead/id/{lead_id}))
- `**LeadDetailModal**` — Modal com informações completas + botões editar/deletar (baseado em permissão)

### Filtros:

- Data, status, ordenação, por usuários (se role permitir)

### RPC para buscar leads com permissão:

- Nova função `get_leads_by_permission(p_usuario_id, start_date, end_date, filters)` que aplica os segmentos vinculados à permissão `lead.ver` do usuário

---

## Etapa 4 — Aba Configurações (`/configuracoes`)

### Sub-abas:

**Perfil:**

- Nome, foto (editável), permissões do usuário (read-only), role, cargo

**Administração** (visível por role admin/supervisor/gerente):

**Sub-aba Leads:**

- Seções retráteis com switch:
  1. "Permitir usuários criarem leads" → `lead.criar`
  2. "Permitir usuários atualizarem leads" → `lead.editar`
  3. "Permitir usuários deletarem leads" → `lead.deletar`
  4. "Quais leads os usuários poderão ver" → `lead.ver`
- Cada seção expandida mostra: seletor de segmento + seletor de quem (usuários, times ou funções) → grava em `usuarios_permissoes`

**Sub-aba Reuniões:**

- Seções retráteis com switch:
  1. "Permitir ver agenda que está marcando" → `agenda.ver`
  2. "Permitir marcar reunião" → `reuniao.marcar`
  3. "Permitir cancelar reunião" → `reuniao.cancelar`
  4. "Permitir marcar reunião realizada" → `reuniao.confirmar`
  5. "Permitir marcar no-show na reunião" → `reuniao.noshow`
- Mesma mecânica: segmento + seletor de quem → grava em `usuarios_permissoes`

---

## Etapa 5 — Sidebar e Rotas

- Adicionar ícones na IconRail: Reuniões, Leads, Configurações
- Novas rotas: `/reunioes`, `/leads`, `/configuracoes`
- Visibilidade baseada nas permissões do usuário

---

## Arquivos a criar/modificar


| Arquivo                                          | Ação                                                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Migration SQL                                    | Adicionar permissões faltantes + colunas bant                                          |
| `src/hooks/usePermissoes.ts`                     | Novo hook de permissões                                                                |
| `src/pages/Reunioes.tsx`                         | Nova página                                                                            |
| `src/pages/Leads.tsx`                            | Nova página                                                                            |
| `src/pages/Configuracoes.tsx`                    | Nova página                                                                            |
| `src/components/reunioes/*`                      | ~5 componentes (List, Card, DetailModal, CriarModal, Filtros)                          |
| `src/components/leads/*`                         | ~4 componentes (List, Card, DetailModal, Filtros)                                      |
| `src/components/configuracoes/*`                 | ~5 componentes (Perfil, AdminLeads, AdminReunioes, PermissaoSection, SegmentoSelector) |
| `supabase/functions/nutshell-bant-sync/index.ts` | Edge Function para BANT                                                                |
| `src/App.tsx`                                    | Novas rotas                                                                            |
| `src/components/AppSidebar.tsx`                  | Novos ícones e links                                                                   |


---

## Ordem de implementação

1. Migrações (permissões + colunas)
2. RPCs (get_user_permissions, get_leads_by_permission)
3. Hook usePermissoes
4. Aba Reuniões (lista + filtros + cards + modais)
5. Aba Leads (lista + filtros + cards + modais)
6. Aba Configurações (perfil + admin)
7. Edge Function nutshell-bant-sync
8. Sidebar + rotas
9. Testes end-to-end