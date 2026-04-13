# Plano: Corrigir Modal de Reunião (3 bugs) + Restaurar redimensionamento de colunas dos Leads

## Resumo

Aplicar as 4 correções pendentes do plano anterior que ainda nao foram implementadas.

---

## 1. Popover overflow no modal (Agenda de quem / Quem está marcando)

**Arquivo**: `src/components/reunioes/CriarReuniaoModal.tsx`

Nos 3 `PopoverContent` (creator, closer, lead), adicionar `modal={true}` no `Popover` e configurar `collisionPadding={16}` + `sideOffset={4}` no `PopoverContent` para evitar que o dropdown saia da tela ou cubra a barra de pesquisa dentro do Dialog.

## 2. Substituir datetime-local por seletor de slots

**Arquivo**: `src/components/reunioes/CriarReuniaoModal.tsx`

- Criar query para buscar o email do closer em `analytics.usuarios` pelo `closerId`
- Passar esse email para `useReuniaoAgenda` (que já existe e consulta o webhook n8n)
- Remover o `<Input type="datetime-local">` e substituir por uma seção de slots agrupados por dia
- Cada slot e um badge clicavel; ao clicar, preenche o `dateTime` selecionado
- Sem closer selecionado: "Selecione a agenda primeiro"
- Sem slots disponíveis: "Nenhum horário disponível"

## 3. Corrigir busca de Lead

**Arquivo**: `src/components/reunioes/CriarReuniaoModal.tsx`

Linha 34: trocar `p_usuario_id: 0` por `p_usuario_id: user?.analyticsId ?? 0` e condicionar `enabled` a `search.length >= 2 && !!analyticsId`.

## 4. Restaurar redimensionamento livre de colunas na lista de Leads

**Arquivo**: `src/components/leads/LeadsListView.tsx`

Linha 235: trocar `className="w-full"` por `className="min-w-full"` na tag `<table>`. Isso permite que a tabela cresça alem do container quando colunas sao redimensionadas, ativando o scroll horizontal do container pai (`overflow-x-auto`).

---

## Arquivos modificados


| Arquivo                                         | Mudanca                                       |
| ----------------------------------------------- | --------------------------------------------- |
| `src/components/reunioes/CriarReuniaoModal.tsx` | Fix popovers, seletor de slots, busca de lead |
| `src/components/leads/LeadsListView.tsx`        | `w-full` -> `min-w-full` na table             |
