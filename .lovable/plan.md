# Plano: Reorganizar bloco superior do Lead Profile

## Resumo

Reorganizar o layout do bloco superior da subview de perfil do lead e tornar Responsavel/Status editaveis via Select, alem de implementar gerenciamento de tags com autocomplete.

## Layout proposto

```text
┌──────────────────────────────────────────────────────┐
│ ← | Nome Lead  |  R$ Valor  |  [Select Responsavel] | [Select Status] │
│     #lead_number                                      │
│     [tag1] [tag2] [+ adicionar tag (popover)]         │
│     Criado por: Fulano  |  Criado em: 01 de Jan, 2025│
│     ████████░░░░ (barra de etapas)                    │
│     [WhatsApp] [Nutshell] [Agendar Reunião]           │
└──────────────────────────────────────────────────────┘
```

## Alteracoes

### 1. Migração SQL -- 2 RPCs + 1 update function

- `**get_all_tags()**`: Retorna `SELECT DISTINCT tag FROM analytics.lead_tags ORDER BY tag` para alimentar o autocomplete
- `**add_lead_tag(p_lead_id, p_tag)**`: Insere em `analytics.lead_tags` (com verificacao de duplicata)
- `**remove_lead_tag(p_lead_id, p_tag)**`: Deleta de `analytics.lead_tags`
- `**update_lead_assignee(p_lead_id, p_assignee_id)**`: Atualiza `assignee_id` em `analytics.leads_formulario`
- `**update_lead_status(p_lead_id, p_status_id)**`: Atualiza `status_id` em `analytics.leads_formulario`

Todas com `SECURITY DEFINER` e verificacao de permissao `lead.editar`.

### 2. Novo hook: `useLeadTags`

- `src/hooks/useLeadTags.ts`
- Busca todas as tags existentes via `get_all_tags`
- Mutations para adicionar/remover tags de um lead

### 3. Novo hook: `useLeadMutations`

- `src/hooks/useLeadMutations.ts`
- Mutations para atualizar assignee e status do lead
- Invalida query `lead-detail` ao mutar

### 4. Atualizar `LeadProfileView.tsx`

**Linha 1 (Nome + Valor + Responsavel + Status):**

- Nome e Valor (Badge) permanecem
- Responsavel: `Select` com lista de usuarios (de `useAllUsuarios`), desabilitado se `!canEditLeads`
- Status: `Select` com lista de statuses (de `useLeadStatuses`), desabilitado se `!canEditLeads`

**Linha 2 (Tags):**

- Tags com badges + botao "+" que abre Popover com Combobox (Command)
- Digitar filtra tags existentes; opcao "Criar tag" aparece se nao existe
- Cada tag tem um "x" para remover

**Linha 3 (Criado por / Criado em):**

Texto simples com label

**Linha 4 (Barra de etapas):**

- Permanece igual

**Linha 5 (Botoes de acao):**

- Mover ActionButtons para ca (remover do topo)

### 5. Arquivos


| Arquivo                                    | Acao                               |
| ------------------------------------------ | ---------------------------------- |
| Migracao SQL                               | Criar 5 RPCs                       |
| `src/hooks/useLeadTags.ts`                 | Novo                               |
| `src/hooks/useLeadMutations.ts`            | Novo                               |
| `src/components/leads/LeadProfileView.tsx` | Modificar layout do bloco superior |
