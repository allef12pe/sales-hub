# Plano: Reestruturar Configurações com Administração e Headers Fixos

## Resumo

Adicionar o módulo "Administração" completo na sidebar de Configurações (Funil, Segmentos, Usuários, Times) e reestruturar Permissões com novas subseções (Reuniões expandida, Administração). Todas as subviews terão um header fixo com breadcrumb/path e ações contextuais.

---

## 1. Componente reutilizável `SubviewHeader`

**Criar:** `src/components/configuracoes/SubviewHeader.tsx`

Header fixo sticky com:

- Breadcrumb/path (ex: "Configurações > Administração > Funil")
- Slot para ações (filtros, busca, abas, botões salvar/cancelar)
- Usado em TODAS as subviews de configurações

```text
┌─ sticky top-0 ──────────────────────────────────────┐
│ ← Configurações > Administração > Funil             │
│ [Aba 1] [Aba 2]         [Busca] [Filtro] [Salvar]   │
└──────────────────────────────────────────────────────┘
```

---

## 2. Sidebar — Adicionar "Administração" com subitens

**Modificar:** `src/components/AppSidebar.tsx` (ConfiguracoesPanel)

Nova estrutura do menu:

```text
Configurações
├── Perfil
├── Administração (colapsável)
│   ├── Funil
│   ├── Segmentos
│   ├── Usuários
│   ├── Times
│   └── Permissões (colapsável)
│       ├── Leads
│       ├── Reuniões
│       └── Administração
```

---

## 3. Rotas novas

**Modificar:** `src/App.tsx`

Novas rotas dentro de `/configuracoes`:

- `/configuracoes/admin/funil` → AdminFunil
- `/configuracoes/admin/segmentos` → AdminSegmentos
- `/configuracoes/admin/usuarios` → AdminUsuarios
- `/configuracoes/admin/times` → AdminTimes
- `/configuracoes/permissoes/reunioes` (expandir com "Quem pode receber reuniões")
- `/configuracoes/permissoes/admin` → AdminPermissoes

---

## 4. Página AdminFunil (Funil)

**Criar:** `src/pages/AdminFunil.tsx`

SubviewHeader fixo com path + abas. Duas abas:

- **Editar Status de Lead**: Tabela com status existentes, botões editar/excluir por linha, botão "Adicionar" no header. Edição inline ou modal simples.
- **Editar Status de Reunião**: Mesmo padrão.

Dados virão de RPCs existentes ou novas (ex: `get_lead_statuses`, `get_reuniao_statuses`). Se não existirem, criar com migrations.

---

## 5. Página AdminSegmentos

**Criar:** `src/pages/AdminSegmentos.tsx`

SubviewHeader fixo com path + botão "Novo Segmento". Lista de segmentos (usa `useSegmentos()`) com:

- Nome, descrição, tipo de entidade, status ativo/inativo
- Botões editar/excluir por linha
- Modal para criar/editar segmento com campos: nome, descrição, entidade_tipo, regras

---

## 6. Página AdminUsuarios

**Criar:** `src/pages/AdminUsuarios.tsx`

SubviewHeader fixo com path + botão "Adicionar Usuário". Lista de usuários (usa `useAllUsuarios()`) com:

- Nome, email, função (role_nome), status
- Botões editar/excluir por linha
- Excluir pede confirmação via AlertDialog
- Modal para criar/editar: campos nome, email, role (select), ativo (switch)

---

## 7. Página AdminTimes

**Criar:** `src/pages/AdminTimes.tsx`

SubviewHeader fixo com path + botão "Novo Time". Lista de times (usa `useTimes()` + `useTimeMembros()`) com:

- Nome, nutshell_id, membros
- Botões editar/excluir por linha
- Excluir pede confirmação
- Modal para criar/editar: nome, nutshell_id, multi-select de usuários (membros)

---

## 8. Página AdminPermissoes (Permissões de Administração)

**Criar:** `src/pages/AdminPermissoes.tsx`

SubviewHeader fixo com path. Cards clicáveis (mesmo padrão de PermissaoSection):

- Quem pode alterar permissões
- Quem pode acessar/editar a área de administração

Cada card abre o `PermissaoEditorView` existente.

---

## 9. Expandir Permissões de Reuniões

**Modificar:** `src/pages/ConfiguracoesPermissoesReunioes.tsx`

Adicionar novo card:

- "Quem pode receber reuniões" (`reuniao.receber`)

---

## 10. Refatorar `PermissaoEditorView` com `SubviewHeader`

**Modificar:** `src/components/configuracoes/PermissaoEditorView.tsx`

Substituir o header atual pelo `SubviewHeader` reutilizável, passando o path (ex: "Permissões > Leads > Criar leads") e as ações (busca, filtros, botões).

---

## 11. Migrations necessárias (se não existirem)

- RPC para CRUD de status de leads (ou tabela `analytics.lead_status`)
- RPC para CRUD de status de reuniões (ou tabela `analytics.reuniao_status`)
- RPCs para CRUD de segmentos, usuários, times (upsert/delete)

---

## Arquivos a criar/modificar


| Arquivo                                                | Ação                                                      |
| ------------------------------------------------------ | --------------------------------------------------------- |
| `src/components/configuracoes/SubviewHeader.tsx`       | Criar — header fixo reutilizável                          |
| `src/components/AppSidebar.tsx`                        | Modificar — adicionar Administração ao ConfiguracoesPanel |
| `src/App.tsx`                                          | Modificar — novas rotas                                   |
| `src/pages/AdminFunil.tsx`                             | Criar — CRUD status lead/reunião com abas                 |
| `src/pages/AdminSegmentos.tsx`                         | Criar — CRUD segmentos                                    |
| `src/pages/AdminUsuarios.tsx`                          | Criar — CRUD usuários                                     |
| `src/pages/AdminTimes.tsx`                             | Criar — CRUD times                                        |
| `src/pages/AdminPermissoes.tsx`                        | Criar — permissões de administração                       |
| `src/pages/ConfiguracoesPermissoesReunioes.tsx`        | Modificar — adicionar "receber reuniões"                  |
| `src/components/configuracoes/PermissaoEditorView.tsx` | Modificar — usar SubviewHeader                            |
| Migrations SQL                                         | Criar — RPCs/tabelas para statuses se necessário          |
