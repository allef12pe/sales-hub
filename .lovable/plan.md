
# Plano: Sistema de Permissões, Aba Reuniões, Aba Leads e Configurações

## Status: EM IMPLEMENTAÇÃO

### ✅ Concluído
1. **Migrações**: Permissões faltantes (`lead.ver`, `agenda.ver`, `reuniao.ver`), colunas `bant`/`bant_status`, RPCs (`get_user_permissions`, `get_reunioes_list`, `get_leads_list`, `upsert_usuario_permissao`, `delete_usuario_permissao`, `get_segmentos_list`, `get_times_list`, `get_roles_list`, `get_all_usuarios`)
2. **Hook `usePermissoes`**: Sistema granular de permissões com cache React Query
3. **Aba Reuniões** (`/reunioes`): Lista de cards, filtros (data, status, agenda), modal de detalhes, modal de criação
4. **Aba Leads** (`/leads`): Lista de cards com classificação MQL, filtros, busca, modal de detalhes, ações rápidas (WhatsApp, Nutshell)
5. **Aba Configurações** (`/configuracoes`): Perfil do usuário, administração com painéis retráteis para Leads e Reuniões
6. **Sidebar e Rotas**: Novos ícones (Reuniões, Leads, Configurações) na IconRail, rotas no App.tsx

### 🔲 Pendente
- Webhook de criação de reunião (aguardando configuração)
- Webhook de horários disponíveis (aguardando configuração)
- Edge Function nutshell-bant-sync (aguardando configuração)
- Testes end-to-end
