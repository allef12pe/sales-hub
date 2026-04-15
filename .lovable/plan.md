

# Correções de UI na página Reunião Realizada

## Problema 1: Duplo background nos botões de data do calendário
O componente `Calendar` (DayPicker) renderiza `<button>` dentro de `<td>`. O `<td>` tem `bg-accent` quando selecionado e o `<button>` também tem `bg-primary`, causando dois backgrounds visíveis. Quando o dia está selecionado, o `<td>` (`cell` com `[&:has([aria-selected])]:bg-accent`) precisa ficar transparente.

### Solução
Editar `src/components/ui/calendar.tsx`:
- Na classe `cell`, trocar `[&:has([aria-selected])]:bg-accent` por `[&:has([aria-selected])]:bg-transparent`

## Problema 2: Campo "Data e Hora do Retorno" sem seletor de hora/minuto
O popover do calendário de retorno (linhas 947-983) só mostra o `Calendar`, sem os seletores de hora e minuto que existem no campo "Data e Hora da Reunião" (linhas 694-730).

### Solução
Editar `src/pages/ReuniaoRealizada.tsx` (linhas 947-983):
- Adicionar estado para controlar abertura do popover de retorno (`returnDatePickerOpen`)
- Substituir o `Calendar` simples pelo mesmo layout `flex` usado no campo de reunião: `Calendar` à esquerda + colunas HR/MIN à direita
- Parsear hora/minuto atuais do `formData.returnDate` (formato `dd/mm/yyyy HH:mm`)
- Ao selecionar hora/minuto, atualizar `formData.returnDate` mantendo a data existente
- Limitar datas passadas baseado em `formData.meetingDate` (já existe)

## Problema 3: Dropdown do SDR limitado pela div pai
O dropdown do SDR (linhas 652-665) está dentro de um `<div className="relative">` com o grid `sm:grid-cols-2`, fazendo com que fique limitado à largura da coluna. O `Select` de "Stage da Lead" usa o componente `Select` do shadcn que renderiza via Portal, escapando do container.

### Solução
Editar `src/pages/ReuniaoRealizada.tsx` (linhas 641-671):
- Substituir o dropdown manual (input + div absoluto) por um `Popover` + `Command` (igual ao usado em `CriarReuniaoModal`) ou por um `Select` com search
- Alternativa mais simples: usar `Popover` com `PopoverContent` que renderiza via Portal, permitindo que o dropdown escape da div pai e mostre conteúdo completo
- Manter a mesma UX de busca por texto

## Arquivos editados
1. `src/components/ui/calendar.tsx` — 1 linha (fix background)
2. `src/pages/ReuniaoRealizada.tsx` — ~60 linhas (time picker no retorno + SDR dropdown via Portal)

