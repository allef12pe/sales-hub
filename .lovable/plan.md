

# Controle de Acesso + Menu Closer

## 1. Controle de acesso na Sidebar

Atualmente `DASHBOARD_ROLES` controla quem vê Métricas. Precisamos granularizar:

- **Métricas (nível 1)**: visível para `ADMIN, SDR_LEADER, CLOSER_LEADER, GROWTH_LEADER` (já está assim)
- **SDR (nível 2)**: visível apenas para `ADMIN, SDR_LEADER`
- **Closer (nível 2, novo)**: visível apenas para `ADMIN, CLOSER_LEADER`
- **Gerencial (nível 2)**: visível para todos que veem Métricas (mantém atual)

Adicionar constantes:
```
const SDR_ROLES = ["ADMIN", "SDR_LEADER"];
const CLOSER_ROLES = ["ADMIN", "CLOSER_LEADER"];
```

Envolver o bloco SDR com `{hasRole(SDR_ROLES) && ...}` e o novo bloco Closer com `{hasRole(CLOSER_ROLES) && ...}`.

## 2. Menu Closer na Sidebar

Adicionar um novo `Collapsible` no mesmo nível de Gerencial e SDR, entre SDR e o fechamento do menu Métricas. Estrutura idêntica ao SDR:

- **Closer** (nível 2, `ml-2`) → navega para `/metricas/closer/metricas`
  - **Métricas dos Closers** (nível 3, `ml-4`) → `/metricas/closer/metricas`
  - **Daily** (nível 3, `ml-4`) → `/metricas/closer/daily`

Variável: `const isCloserActive = location.pathname.startsWith("/metricas/closer");`

## 3. Páginas placeholder

Criar dois novos arquivos:

- **`src/pages/CloserMetricas.tsx`**: placeholder com ícone + "Métricas dos Closers" + "Em desenvolvimento"
- **`src/pages/CloserDaily.tsx`**: placeholder com ícone + "Daily dos Closers" + "Em desenvolvimento"

Seguir o mesmo padrão de `Gerencial.tsx`.

## 4. Rotas em App.tsx

Adicionar dentro do bloco protegido:
```
<Route path="/metricas/closer/metricas" element={<CloserMetricas />} />
<Route path="/metricas/closer/daily" element={<CloserDaily />} />
```

## Arquivos
- **Editar**: `src/components/AppSidebar.tsx`
- **Editar**: `src/App.tsx`
- **Criar**: `src/pages/CloserMetricas.tsx`
- **Criar**: `src/pages/CloserDaily.tsx`

