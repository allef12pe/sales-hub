
## Adicionar campos condicionais de Lost na página /reuniao-realizada

### Objetivo
Quando o closer selecionar um stage classificado como Lost/Retrabalho, surgem dois campos novos:
1. **Descrição do Lost** (Opcional) — textarea livre
2. **Motivo do Lost** (Obrigatório **somente** nesses stages) — select com opções vindas de `analytics.nutshell_outcomes`

Stages que disparam os campos:
- Lost
- Lost XP
- Retrabalho
- Retrabalho XP

Em qualquer outro stage (ex.: "Retorno de proposta"), os campos não aparecem e o motivo do lost **não é exigido** na validação.

---

## Observações importantes incorporadas

### 1) Obrigatoriedade contextual do motivo
- O `Motivo do Lost` só é validado como obrigatório se `leadStage` estiver em uma das 4 opções acima.
- Se o usuário trocar para um stage não-lost (ex.: Retorno de proposta), a validação ignora completamente o campo.
- Os valores anteriormente preenchidos serão limpos automaticamente ao sair de um stage lost/retrabalho, evitando submeter dados de lost por engano.

### 2) Labels sem prefixo "[Closer]"
- Será removido o prefixo textual "[Closer]" das labels e mensagens de toast onde aplicável.
- Os **emojis serão mantidos**, pois o usuário está acostumado e prefere assim.
- Aplica-se aos novos campos e revisão pontual nos textos próximos da nova seção (sem mexer em copy de outras seções não relacionadas).

---

## Backend — acesso ao `analytics.nutshell_outcomes`

A tabela está no schema `analytics`, que só pode ser acessado via RPC `SECURITY DEFINER` (constraint do projeto). Será criada uma RPC dedicada:

### Nova RPC: `get_lost_outcomes()`
- `SECURITY DEFINER`, `search_path = analytics, public`
- Retorna apenas as 5 opções fixas pedidas:
  - id 11 — Projeto adiado
  - id 12 — Fechou com concorrente
  - id 13 — Parou de responder
  - id 17 — Quer simulação
  - id 18 — Desistiu/Não tem interesse
- Filtro `WHERE id IN (11,12,13,17,18)` direto na RPC
- Retorno: `id bigint`, `nome text` (e `nutshell_id` se disponível na tabela, para uso futuro no envio ao Nutshell)
- Autorização padrão: `auth_check_autenticacao()` no início da função

Migração será criada via ferramenta de migration do Supabase.

---

## Frontend

### `src/hooks/useCloserForm.ts`
Acrescentar ao state:
- `lostDescription: string` (default `""`)
- `lostReasonId: string` (default `""`)

Ajustar `validateAll`:
- Definir constante `LOST_STAGES = ["Lost", "Lost XP", "Retrabalho", "Retrabalho XP"]` (match case-insensitive e com trim, para resistir a variações de cadastro).
- Adicionar erro `lostReasonId: "Obrigatório"` **apenas se** `LOST_STAGES.includes(formData.leadStage)` e `lostReasonId` vazio.
- `lostDescription` nunca entra em `errors` (é opcional).

Ajustar `updateField` / efeito derivado:
- Quando `leadStage` mudar para um valor fora de `LOST_STAGES`, resetar `lostDescription` e `lostReasonId` para `""` para evitar payload inconsistente.

Atualizar `CloserFormErrors` para incluir `"lostReasonId"`.

### Novo hook: `src/hooks/useLostOutcomes.ts`
- `useQuery` chamando `supabase.rpc("get_lost_outcomes")`
- `staleTime` longo (5 min) — lista praticamente estática
- Habilitado apenas quando o stage atual está em `LOST_STAGES` (lazy load)

### `src/pages/ReuniaoRealizada.tsx`
Na **Seção 2 — Avaliação Inicial**, logo após o campo `leadStage`, renderizar condicionalmente um bloco com os dois novos campos quando o stage selecionado estiver em `LOST_STAGES`:

- **Descrição do Lost** (opcional)
  - `Textarea` ligado a `formData.lostDescription`
  - Label: `📝 Descrição do Lost (opcional)`
  - Placeholder amigável em PT-BR

- **Motivo do Lost** (obrigatório nesse contexto)
  - `Select` (Shadcn) ligado a `formData.lostReasonId`
  - Label: `🚫 Motivo do Lost`
  - Asterisco/indicação de obrigatório, com mensagem de erro vinda de `errors.lostReasonId`
  - Opções carregadas do `useLostOutcomes`
  - Estado de loading enquanto a RPC retorna

A renderização condicional usa o helper `isLostStage(leadStage)` exportado de `useCloserForm.ts` para manter consistência entre validação, reset e UI.

### Limpeza de copy "[Closer]"
- Buscar ocorrências do prefixo `[Closer]` nos labels e toasts da página `ReuniaoRealizada.tsx` (e arquivos diretamente acoplados a ela) e remover apenas o prefixo, preservando os emojis.
- Não alterar copy de outras páginas/módulos para não causar efeitos colaterais.

---

## Envio ao webhook / payload
- Incluir no payload de submissão:
  - `lostDescricao`: string (pode ser vazia)
  - `lostMotivo`: `{ id: number, nome: string }` ou `null` quando não estiver em stage de lost
- Quando o stage não for lost, **forçar** `lostDescricao = ""` e `lostMotivo = null`, mesmo que houvesse algum resíduo no state.

---

## Validação após implementar
1. Selecionar stage `Retorno de proposta` → campos não aparecem, submit funciona normalmente.
2. Selecionar `Lost` → campos aparecem; submit sem motivo bloqueia com erro PT-BR.
3. Selecionar `Lost XP`, `Retrabalho`, `Retrabalho XP` → mesmo comportamento que `Lost`.
4. Selecionar `Lost`, preencher motivo e descrição, depois mudar para `Retorno de proposta` → campos somem e os valores são descartados (não vão no payload).
5. RPC `get_lost_outcomes` retorna exatamente as 5 opções (ids 11, 12, 13, 17, 18).
6. Labels sem `[Closer]`, emojis preservados.

---

## Arquivos impactados
- Nova migration SQL: criar `analytics.get_lost_outcomes()`
- `src/hooks/useCloserForm.ts` (state, validação, helper `isLostStage`, reset)
- `src/hooks/useLostOutcomes.ts` (novo)
- `src/pages/ReuniaoRealizada.tsx` (UI condicional + remoção do prefixo `[Closer]`)
- Ajuste de payload no submit dessa página (mesmo arquivo)
