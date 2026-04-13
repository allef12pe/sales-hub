

# Plano: Corrigir retorno de horários da agenda

## Problema

1. O hook `useReuniaoAgenda` espera slots no formato `{ inicio, fim }`, mas a API retorna `{ options: [{ name, value }] }`
2. A linha 53 do hook tenta `data?.slots ?? data?.horarios` mas nunca tenta `data?.options`
3. O tipo `AgendaSlot` não corresponde ao formato real da API
4. O modal não exibe erro quando a consulta falha

## Correções

### 1. `src/hooks/useReuniaoAgenda.ts`

- Alterar o tipo `AgendaSlot` para `{ name: string; value: string }` (onde `name` = "13/04/2026, 15:00:00" e `value` = "2026-04-13T18:00:00.000Z")
- Na linha 53, parsear a resposta como `data?.options ?? []`
- Manter `retry: 1` e propagar erros corretamente

### 2. `src/components/reunioes/CriarReuniaoModal.tsx`

- Atualizar `groupSlotsByDay` para usar `slot.value` (ISO string) como referência de data
- Nos badges de horário, exibir o `slot.name` ou formatar a partir de `slot.value`
- Adicionar exibição de erro: quando `useReuniaoAgenda` retorna `isError`, mostrar mensagem vermelha "Erro ao consultar agenda. Tente novamente."
- O estado de loading (`agendaLoading`) com spinner já existe e será mantido

## Arquivos modificados

| Arquivo | Mudança |
|---|---|
| `src/hooks/useReuniaoAgenda.ts` | Tipo `AgendaSlot` → `{ name, value }`, parse `data?.options` |
| `src/components/reunioes/CriarReuniaoModal.tsx` | Adaptar slots ao novo tipo, exibir erro |

