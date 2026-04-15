

# Correção: Estado ativo dos ícones na Sidebar

## Problema
Os botões de **Reuniões**, **Leads** e **Reunião Realizada** no Icon Rail nunca mostram estado ativo porque o `className` deles está hardcoded como inativo — diferente de Home, Comercial e Configurações que verificam `isComercialActive`/`isConfiguracoesActive`.

## Solução

### `src/components/AppSidebar.tsx`

**1. Passar flags de rota ativa ao `IconRail`** (já existem `isComercialActive` e `isConfiguracoesActive`; adicionar 3 novas):

```ts
const isReunioesActive = p.startsWith("/reunioes");
const isLeadsActive = p.startsWith("/leads");
const isReuniaoRealizadaActive = p.startsWith("/reuniao-realizada");
```

**2. Atualizar a prop interface do `IconRail`** para receber essas 3 flags.

**3. Usar as flags no className** dos 3 botões (linhas ~387-431), trocando o `"text-muted-foreground hover:..."` fixo pelo mesmo padrão condicional usado em Home/Comercial:

```tsx
// Reuniões
className={cn(
  "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
  isReunioesActive
    ? "bg-sidebar-accent text-sidebar-foreground"
    : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
)}

// Leads (mesma lógica com isLeadsActive)
// Reunião Realizada (mesma lógica com isReuniaoRealizadaActive)
```

**4. Corrigir a lógica do Home** — atualmente Home fica ativa quando nenhum dos outros está ativo (`!isComercialActive && !isConfiguracoesActive`). Precisa incluir as 3 novas flags na negação:

```tsx
!isComercialActive && !isConfiguracoesActive && !isReunioesActive && !isLeadsActive && !isReuniaoRealizadaActive
```

## Total: 1 arquivo editado, ~15 linhas alteradas

