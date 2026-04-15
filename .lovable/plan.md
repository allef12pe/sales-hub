

# Fase 1: Front-end do Formulario RR — Plano com dados corretos

## Resumo
Copiar os componentes visuais do projeto "Formulario RR" para o Hub, adaptando imports e autenticacao. Nesta fase o submit envia ao webhook existente; hooks de dados (SDR list, produtos, etapas) ja funcionam pois usam as mesmas RPCs do Supabase.

## Mapeamento de Auth (corrigido)

| RR (CloserAuthContext) | Hub (AuthContext) | Tipo |
|---|---|---|
| `closer.id` | `user.analyticsId` | `number` |
| `closer.name` | `user.name` | `string` |
| `closer.email` | `user.email` | `string` |
| `closer.avatarUrl` | `user.photoUrl` | `string` |
| `closer.nutshellId` | `user.nutshellId` | `number` |
| `isAuthorized` | sempre `true` (ProtectedRoute) | - |
| `isLoading` | removido (ProtectedRoute ja trata) | - |

## Arquivos a criar (7 novos)

### 1. Hooks (3 arquivos — copia direta)
- **`src/hooks/useCloserForm.ts`** — copia integral (estado local do formulario, localStorage draft, validacao). Auto-contido.
- **`src/hooks/useReferralForm.ts`** — copia integral (leads de indicacao, localStorage draft). Auto-contido.
- **`src/hooks/useNutshellLookup.ts`** — copia integral (busca lead por numero via `analytics.leads_formulario`). Usa o mesmo `supabase` client.

### 2. Componente (1 arquivo)
- **`src/components/reuniao-realizada/LeadBlock.tsx`** — copia do RR, ajuste de import de `useReferralForm` para `@/hooks/useReferralForm`.

### 3. Paginas (3 arquivos)

**`src/pages/ReuniaoRealizada.tsx`** — adaptacao de `ReferralForm.tsx`:
- Substituir `useCloserAuthContext()` por `useAuth()` do Hub
- `closer.id` → `user?.analyticsId` (number)
- `closer.nutshellId` → `user?.nutshellId` (number)
- `closer.name` → `user?.name`, `closer.email` → `user?.email`
- Remover bloco "Acesso Negado" e loading de auth (linhas 625-654)
- Navegacao: `/history` → `/reuniao-realizada/history`
- Submit permanece funcional (webhook POST ja existe)

**`src/pages/ReuniaoRealizadaHistory.tsx`** — adaptacao de `HistoryRR.tsx`:
- Substituir `useCloserAuthContext()` por `useAuth()`
- `closer.nutshellId` → `user?.nutshellId`
- Navegacao: `/history/:id` → `/reuniao-realizada/history/:id`
- Exportar interface `RREntry` para uso no Detail

**`src/pages/ReuniaoRealizadaDetail.tsx`** — adaptacao de `HistoryRRDetail.tsx`:
- Substituir `useCloserAuthContext()` por `useAuth()`
- `closer.nutshellId` → `user?.nutshellId`
- Link de volta: `/history` → `/reuniao-realizada/history`
- Importar `RREntry` de `ReuniaoRealizadaHistory`

## Arquivos a editar (2 existentes)

### `src/App.tsx`
Adicionar 3 rotas dentro do bloco ProtectedRoute > AppLayout:
```
<Route path="/reuniao-realizada" element={<ReuniaoRealizada />} />
<Route path="/reuniao-realizada/history" element={<ReuniaoRealizadaHistory />} />
<Route path="/reuniao-realizada/history/:id" element={<ReuniaoRealizadaDetail />} />
```

### `src/components/AppSidebar.tsx`
- Importar `FileText` de lucide-react
- Adicionar icone no IconRail entre "Leads" e o Separator inferior:
```tsx
<Tooltip>
  <TooltipTrigger asChild>
    <button onClick={() => onSectionClick("reuniao-realizada")} ...>
      <FileText className="h-5 w-5" />
    </button>
  </TooltipTrigger>
  <TooltipContent side="right">Reuniao Realizada</TooltipContent>
</Tooltip>
```
- Adicionar handler em `handleSectionClick`:
```tsx
if (section === "reuniao-realizada") {
  setActiveSection("reuniao-realizada");
  navigate("/reuniao-realizada");
}
```
- Adicionar no MobileNav:
```tsx
<LeafItem to="/reuniao-realizada" label="Reuniao Realizada" ... />
```

## O que NAO sera alterado
- Nenhum arquivo existente sofre alteracao estrutural
- Apenas `App.tsx` (3 rotas) e `AppSidebar.tsx` (1 icone + 1 handler) recebem edicoes pontuais
- Todos os componentes UI do Hub permanecem intactos

## Total: 7 arquivos novos + 2 edicoes pontuais

