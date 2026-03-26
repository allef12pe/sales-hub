

# Layout com Sidebar Dinâmica e Home por Role (Revisado)

## Resumo
Criar sidebar colapsável com apenas 3 itens (Home, Dashboards, Perfil) e duas páginas: Home (título por role) e ComercialDashboard (placeholder). Sem header superior.

## Arquivos a Criar/Modificar

### 1. `src/components/AppSidebar.tsx` (criar)
- Sidebar usando Shadcn `Sidebar` com `collapsible="icon"`
- Logo 12P no topo
- Menu com 3 itens apenas:
  - **Home** (ícone Home, link `/`)
  - **Dashboards** (grupo colapsável com ícone BarChart3):
    - Sub-item **Comercial** (`/dashboards/comercial`) — visível APENAS para ADMIN, SDR_LEADER, CLOSER_LEADER, GROWTH_LEADER
  - **Perfil** (ícone User, no footer da sidebar) — apenas botão de logout por enquanto
- `SidebarTrigger` embutido dentro da própria sidebar (no topo ou rodapé)

### 2. `src/components/AppLayout.tsx` (criar)
- Layout wrapper com `SidebarProvider` + `AppSidebar` + área de conteúdo
- **Sem header fino** — apenas sidebar + `<Outlet />`
- Estrutura: `SidebarProvider > div.flex.w-full > AppSidebar + main`

### 3. `src/pages/Home.tsx` (criar)
- Se role ADMIN: título "ADMIN COMMAND CENTER" + subtítulo "Visão Geral do Time"
- Se outro role: título "Olá, [Nome]!" + subtítulo "Visão geral de performance"
- Conteúdo placeholder minimalista

### 4. `src/pages/ComercialDashboard.tsx` (criar)
- Página placeholder: título "Dashboard Comercial" + texto "Em breve"

### 5. `src/App.tsx` (modificar)
- Rotas autenticadas dentro de `AppLayout`:
  - `/` → Home
  - `/dashboards/comercial` → ComercialDashboard
- `/login` fora do layout
- Remover rota `/dashboard` antiga

### 6. `src/pages/Dashboard.tsx` (remover)
- Substituído pela Home

## Detalhes Técnicos

```text
Estrutura de Rotas:
  /login                    → Login (sem sidebar)
  /                         → AppLayout > Home
  /dashboards/comercial     → AppLayout > ComercialDashboard

Menu Sidebar (3 itens):
  Home              → todos
  Dashboards >
    Comercial       → ADMIN, SDR_LEADER, CLOSER_LEADER, GROWTH_LEADER
  Perfil (footer)   → todos (só logout)

Permissões:
  Se user.roles não inclui nenhum dos roles permitidos → 
    grupo Dashboards fica oculto ou vazio
```

