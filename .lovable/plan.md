

# Plano: Ajustes no Lead Profile

## 1. Botão "Agendar Reunião" funcional

O `CriarReuniaoModal` precisa aceitar uma prop opcional `preSelectedLead` para travar o lead. Quando fornecida, o campo de busca de lead fica desabilitado e o lead já vem selecionado.

**Arquivos:**
- `CriarReuniaoModal.tsx` — nova prop `preSelectedLead?: { id, nome, empresa, lead_number }`. No `useEffect` de reset, se `preSelectedLead` existir, seta `selectedLead` com ele. O Popover de lead fica desabilitado.
- `LeadProfileView.tsx` — importar `CriarReuniaoModal` e `usePermissoes`. Estado `showReuniaoModal`. O botão "Agendar Reunião" fica habilitado se `canCreateMeetings`, ao clicar abre o modal passando o lead como `preSelectedLead`.

## 2. Barra de etapas em formato de flechas (chevron/arrow steps)

Substituir as barras arredondadas por elementos em forma de flecha usando CSS `clip-path`. Cada etapa mostra o nome do status.

```text
┌──────────\  ┌──────────\  ┌──────────\
│ Etapa X   > │ Etapa Y   > │ Etapa Z   >
└──────────/  └──────────/  └──────────/
```

**Arquivo:** `LeadProfileView.tsx` — substituir o `div` com `h-2 rounded-full` por componentes com `clip-path: polygon(...)` que formam setas, exibindo `s.status` como texto dentro.

## 3. Lead Profile em rota separada `/leads/:leadNumber`

- **`App.tsx`**: Adicionar rota `<Route path="/leads/:leadNumber" element={<Leads />} />` antes da rota `/leads`.
- **`Leads.tsx`**: Usar `useParams` para ler `leadNumber`. Se presente, buscar o lead por `lead_number` (nova RPC ou adaptar `get_leads_paginated` com search exato). Renderizar `LeadProfileView` diretamente. O `onBack` faz `navigate("/leads")`. Ao clicar em um lead na lista, faz `navigate(\`/leads/${lead.lead_number}\`)` em vez de `setSelectedLeadId`.
- **RPC necessária**: `get_lead_id_by_number(p_lead_number)` — retorna o `id` do lead pelo `lead_number`. Simples SELECT.

## Arquivos modificados

| Arquivo | Ação |
|---|---|
| Migração SQL | Criar RPC `get_lead_id_by_number` |
| `src/App.tsx` | Adicionar rota `/leads/:leadNumber` |
| `src/pages/Leads.tsx` | Usar `useParams`, navegar por URL |
| `src/components/leads/LeadProfileView.tsx` | Botão reunião funcional + barra de flechas |
| `src/components/reunioes/CriarReuniaoModal.tsx` | Prop `preSelectedLead` |

