# Plano: Corrigir barra de etapas (chevron)

## Problemas

1. **Clip-path cortado**: O clip-path atual cria formas irregulares que ficam cortadas. Precisa seguir o padrão Nutshell: retângulos com ponta de seta, sem sobreposição.
2. **Usando statuses em vez de etapas**: A barra mostra `lead_status` mas deveria mostrar `lead_etapas` (tabela `analytics.lead_etapas`, campo `etapa_id` em `leads_formulario`).
3. **Clicável**: Clicar em uma etapa deve alterar o `etapa_id` do lead. Mas antes abrirá modal de confirmação para o usuário.

## Mudanças

### 1. Migração SQL

- Alterar `get_lead_detail` para retornar `etapa_id` e `etapa_nome` (JOIN com `analytics.lead_etapas`).
- Criar RPC `get_lead_etapas_ordered()` -- retorna todas as etapas ordenadas por `ordem`.
- Criar RPC `update_lead_etapa(p_lead_id, p_etapa_id)` -- atualiza `etapa_id` em `leads_formulario`.

### 2. Hooks (novos)

- `useLeadEtapas()` -- chama `get_lead_etapas_ordered`.
- `useUpdateLeadEtapa(leadId)` -- mutation que chama `update_lead_etapa`.

### 3. `LeadDetail` interface

- Adicionar `etapa_id: number | null` e `etapa_nome: string | null`.

### 4. `ChevronSteps` (LeadProfileView.tsx)

- Receber etapas em vez de statuses.
- Corrigir clip-path para estilo Nutshell: cada step é um retângulo com seta à direita, sem gaps/cortes. Usar margem negativa para sobreposição suave.
- Tornar cada etapa clicável (`onClick` chama `updateEtapa.mutate(etapa.id)`).
- Cursor pointer nas etapas.

### 5. Clip-path corrigido (estilo Nutshell)

```text
Primeiro:  polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%)
Meio:      polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%)
Último:    polygon(0 0, 100% 0, 100% 100%, 0 100%, 12px 50%)
```

## Arquivos


| Arquivo                                    | Acao                                                                       |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| Migração SQL                               | 3 RPCs (get_lead_etapas_ordered, update_lead_etapa, alter get_lead_detail) |
| `src/hooks/useLeadEtapas.ts`               | Novo hook                                                                  |
| `src/hooks/useLeadMutations.ts`            | Adicionar useUpdateLeadEtapa                                               |
| `src/hooks/useLeadDetail.ts`               | Adicionar etapa_id/etapa_nome à interface                                  |
| `src/components/leads/LeadProfileView.tsx` | ChevronSteps com etapas clicáveis + clip-path corrigido                    |
