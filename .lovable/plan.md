

# Reestruturação de Rotas e Sidebar

## Resumo
Migrar toda a estrutura de `/metricas` para `/comercial`, reorganizar a sidebar com a nova hierarquia (Pré-Vendas > Gerencial/Individual, Closers > Gerencial/Individual) e criar páginas placeholder para novas rotas.

## 1. Rotas (`src/App.tsx`)

**Remover**:
- `/metricas/closer/metricas` (e import de `CloserMetricas`)
- `/metricas/sdr/metricas` (e import de `SdrMetricas`)

**Alterar path** (manter componente):
| Rota antiga | Rota nova |
|---|---|
| `/metricas` | `/comercial` |
| `/metricas/gerencial` | `/comercial/prevendas` |
| `/metricas/gerencial/leads` | `/comercial/prevendas/gerencial/leads` |
| `/metricas/gerencial/atendimento` | `/comercial/prevendas/gerencial/atendimento` |
| `/metricas/gerencial/custos` | `/comercial/prevendas/gerencial/custos` |
| `/metricas/sdr/daily` | `/comercial/prevendas/gerencial/weekly` |
| `/metricas/closer/daily` | `/comercial/closer/gerencial/weekly` |

**Criar** (placeholder "em desenvolvimento"):
| Rota | Componente novo |
|---|---|
| `/comercial/prevendas/gerencial` | `PreVendasGerencial.tsx` |
| `/comercial/prevendas/individual` | `PreVendasIndividual.tsx` |
| `/comercial/closer/gerencial` | `CloserGerencial.tsx` |
| `/comercial/closer/gerencial/oportunidades` | `CloserOportunidades.tsx` |
| `/comercial/closer/gerencial/follow` | `CloserFollow.tsx` |
| `/comercial/closer/gerencial/custos` | `CloserCustos.tsx` |
| `/comercial/closer/individual` | `CloserIndividual.tsx` |

**Excluir arquivos**: `src/pages/CloserMetricas.tsx`, `src/pages/SdrMetricas.tsx`

## 2. Sidebar (`src/components/AppSidebar.tsx`)

Nova hierarquia (substituindo a atual):

```text
Home
Comercial (icon: BarChart3)
  ├── Pré-Vendas
  │   ├── Gerencial
  │   │   ├── Métricas de Leads
  │   │   ├── Métricas de Atendimento
  │   │   ├── Custos
  │   │   └── Weekly
  │   └── Individual
  └── Closers (CLOSER_ROLES)
      ├── Gerencial
      │   ├── Métricas de Oportunidades
      │   ├── Métricas de Follow
      │   ├── Custos
      │   └── Weekly
      └── Individual
```

Atualizar variáveis de detecção de rota ativa:
- `isDashboardActive` → `pathname.startsWith("/comercial")`
- `isPreVendasActive` → `pathname.startsWith("/comercial/prevendas")`
- `isPreVendasGerencialActive` → `pathname.startsWith("/comercial/prevendas/gerencial")`
- `isCloserActive` → `pathname.startsWith("/comercial/closer")`
- `isCloserGerencialActive` → `pathname.startsWith("/comercial/closer/gerencial")`

Renomear label "Métricas" → "Comercial", "Gerencial" → "Pré-Vendas", "SDR" → removido (absorvido por Pré-Vendas).

Pré-Vendas visível para `DASHBOARD_ROLES` (ADMIN, SDR_LEADER, CLOSER_LEADER, GROWTH_LEADER). Closers visível para `CLOSER_ROLES` (ADMIN, CLOSER_LEADER).

## 3. Novas páginas placeholder

Criar 7 arquivos em `src/pages/` seguindo o padrão existente (ícone + título + "Em desenvolvimento"):
- `PreVendasGerencial.tsx`
- `PreVendasIndividual.tsx`
- `CloserGerencial.tsx` (substituindo o antigo `CloserMetricas.tsx`)
- `CloserOportunidades.tsx`
- `CloserFollow.tsx`
- `CloserCustos.tsx`
- `CloserIndividual.tsx`

## Arquivos
- **Editar**: `src/App.tsx`, `src/components/AppSidebar.tsx`
- **Criar**: 7 páginas placeholder listadas acima
- **Excluir**: `src/pages/CloserMetricas.tsx`, `src/pages/SdrMetricas.tsx`

