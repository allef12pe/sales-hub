

# Plano: Corrigir acesso à tabela `integracoes` + Sistema de feedback de permissões na UI

## Problema 1: Tabela `integracoes` inacessível

O hook `useReuniaoAgenda` tenta acessar `analytics.integracoes` via PostgREST (`.schema("analytics").from("integracoes")`), mas o schema `analytics` não é exposto pela API REST do Supabase. A solução é criar uma RPC `SECURITY DEFINER` para buscar as credenciais.

## Problema 2: Permissões na UI

Atualmente, o sistema de permissões (`usePermissoes`) já retorna flags como `canCreateMeetings`, `canViewLeads`, etc. Porém:
- Botões são **escondidos** quando sem permissão (ex: `{canCreateMeetings && <Button>}`)
- O correto é: se não pode **ver**, esconde; se não pode **agir** (criar/editar/deletar), mostra o botão **desabilitado com tooltip** explicando a falta de permissão

## Correções

### 1. Nova RPC: `get_n8n_credentials`

Criar migração com uma função `SECURITY DEFINER` que retorna `apikey` e `header` da tabela `analytics.integracoes` para o serviço `n8n`. Restringe ao usuário autenticado.

```sql
CREATE OR REPLACE FUNCTION public.get_n8n_credentials()
RETURNS TABLE(apikey text, header text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'public'
AS $$
  SELECT i.apikey::text, i.header::text
  FROM analytics.integracoes i
  WHERE i.servico = 'n8n'
  LIMIT 1;
$$;
```

### 2. Atualizar `useReuniaoAgenda.ts`

Substituir a chamada `.schema("analytics").from("integracoes")` por `supabase.rpc("get_n8n_credentials")`.

### 3. Componente `PermissionButton`

Criar um componente reutilizável que encapsula `Button` + `Tooltip`:
- Se `allowed=true`: renderiza o botão normalmente
- Se `allowed=false`: renderiza o botão com `disabled` + `Tooltip` com mensagem "Você não tem permissão para esta ação"
- Se `hidden=true` e `allowed=false`: não renderiza nada (para permissões de visualização)

### 4. Aplicar `PermissionButton` nos seguintes locais

| Local | Permissão | Comportamento |
|---|---|---|
| `Reunioes.tsx` - "Nova Reunião" | `canCreateMeetings` | Disabled + tooltip |
| `Reunioes.tsx` - Página inteira | `canViewMeetings` | Esconder se false |
| `Leads.tsx` - Ações de edição | `canEditLeads` | Disabled + tooltip |
| `Leads.tsx` - Página inteira | `canViewLeads` | Esconder se false |
| `ReuniaoCard.tsx` / `ReuniaoDetailModal.tsx` - Ações | `canCancelMeetings`, `canConfirmMeetings`, `canMarkNoShow` | Disabled + tooltip |

### 5. Expandir `usePermissoes` com flags adicionais

Adicionar as permissões que existem na tabela `analytics.permissoes` mas ainda não estão expostas no hook:
- `canEditMeetings` → `reuniao.editar`
- `canReceiveMeetings` → `reuniao.receber`

## Arquivos modificados

| Arquivo | Mudança |
|---|---|
| `supabase/migrations/xxx_get_n8n_credentials.sql` | Nova RPC |
| `src/hooks/useReuniaoAgenda.ts` | Usar RPC ao invés de query direta |
| `src/components/ui/PermissionButton.tsx` | Novo componente Button + Tooltip |
| `src/hooks/usePermissoes.ts` | Adicionar flags faltantes |
| `src/pages/Reunioes.tsx` | Usar PermissionButton |
| `src/pages/Leads.tsx` | Usar PermissionButton |
| `src/components/reunioes/ReuniaoCard.tsx` | Usar PermissionButton nas ações |
| `src/components/reunioes/ReuniaoDetailModal.tsx` | Usar PermissionButton nas ações |

