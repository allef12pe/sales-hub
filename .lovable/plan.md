

# Plano: Corrigir feedback de loading/erro nos slots de agenda

## Problema raiz

A cadeia de dados é: `closerId` → `useCloserEmail` → `closerEmail` → `useReuniaoAgenda`. O modal só verifica `agendaLoading` e `agendaError`, mas ignora completamente o estado de `useCloserEmail`. Quando o closer é selecionado:

1. `useCloserEmail` começa a carregar (isLoading=true)
2. `useReuniaoAgenda` tem `enabled: false` (email ainda é null), então `agendaLoading=false`
3. A UI cai na condição `!agendaSlots` → mostra "Nenhum horário disponível" imediatamente
4. Se `useCloserEmail` falhar, nenhum erro é exibido

## Correção

**Arquivo**: `src/components/reunioes/CriarReuniaoModal.tsx`

1. Extrair `isLoading` e `isError` de `useCloserEmail`:
```ts
const { data: closerEmail, isLoading: emailLoading, isError: emailError } = useCloserEmail(closerId);
```

2. Combinar os estados de loading e erro na seção "Data e Horário":
- Loading: `emailLoading || agendaLoading` → mostrar spinner "Consultando agenda..."
- Erro: `emailError || agendaError` → mostrar "Erro ao consultar agenda"
- "Nenhum horário": só mostrar quando ambas queries terminaram sem erro e `agendaSlots` está vazio

Isso são ~3 linhas alteradas nas condições das linhas 216, 222 e 225.

