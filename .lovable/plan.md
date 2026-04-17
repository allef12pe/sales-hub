

## Plano: Modal de etapa, próxima etapa dinâmica, contrato, e fix `lf.nome`

### Resumindo as 4 tarefas

1. **Modal automático ao falhar mudança de status** — em vez de só toast de erro, abrir modal com `DynamicFormBuilder` para preencher os campos faltantes do status alvo.
2. **"Dados da etapa" baseado em `proxima_etapa`** — ao invés de mostrar formulário do status atual, mostrar do próximo. Tornar genérico via metadados.
3. **Suportar entidade `contrato`** (relacionada a venda) no formulário dinâmico.
4. **Bug `lead_nome`/`lead_empresa` exigidos mesmo preenchidos** — corrigir.

---

### Resposta às dúvidas

**Por que `lf.nome` na entidade `won` está bugado:**
Os atributos `lead_nome` (id 52) e `lead_empresa` (id 53) estão cadastrados com `entidade_tipo='won'` mas `sql_expression='lf.nome'`/`lf.empresa`. As RPCs atuais fazem o roteamento pela coluna `entidade_tipo` (e não pelo alias do `sql_expression`). Portanto:
- `get_etapa_dados`: vê `entidade_origem='won'` → tenta `SELECT nome FROM wons_novo` → coluna não existe → captura exceção → retorna `NULL`.
- `save_etapa_dados`: idem → grava no `etapa_dados` JSONB.

Resultado: valor real em `leads_formulario.nome` é ignorado, campo obrigatório nunca é considerado preenchido.

Sua intuição (`JOIN`) está correta conceitualmente, mas a RPC não interpreta SQL — ela só pega o alias. **Solução escolhida: usar o prefixo do alias (`lf.`, `lp.`, `cl.`, etc.) como fonte da verdade do roteamento**, não a coluna `entidade_tipo`. Isso permite que um atributo "pertença" a uma entidade (won, para fins de configuração de formulário) mas leia/grave em outra tabela física.

**Como tornar o "próxima etapa" genérico:**
As três tabelas de status já têm a coluna `proxima_etapa` (bigint, FK auto-referente):
- `wons_status.proxima_etapa` ✓
- `reuniao_status.proxima_etapa` ✓
- `lead_etapas.proxima_etapa` ✓ (mas `lead_status` **não tem**)

Proposta: criar **uma única RPC `get_proxima_etapa(p_entidade_tipo, p_status_id)`** que mapeia internamente entidade → tabela de status → retorna `proxima_etapa`. O frontend chama essa RPC genericamente. Para `lead`, adicionar coluna `proxima_etapa` em `lead_status`.

---

### Mudanças

#### 1. Migração SQL

**a)** Adicionar `proxima_etapa BIGINT` em `analytics.lead_status`.

**b)** Criar RPC `get_proxima_etapa(p_entidade_tipo text, p_status_id bigint) RETURNS bigint` — `CASE` por entidade.

**c)** Registrar entidade `contrato` em `entidade_atributo` com seus campos (ex: `link_contrato`, `valido`, `external_id`). Adicionar suporte nas RPCs `get_etapa_dados`/`save_etapa_dados` (resolver via `won_id = p_entity_id`).

**d)** Reescrever `get_etapa_dados` e `save_etapa_dados` para **rotear pelo alias** do `sql_expression` (`lf.` → leads_formulario, `lp.` → lead_perfil, `cl.` → cliente, `w.` → wons_novo, `r.` → reuniao_novo, `pg.` → wons_pagamento, `ct.` → contrato), com fallback para `entidade_tipo` quando não houver alias. Isso resolve o bug do `lead_nome`/`lead_empresa` sem precisar mexer nos dados existentes.

#### 2. Hook novo `useProximaEtapa.ts`

```ts
useProximaEtapa(entidadeTipo, statusId) → { data: nextStatusId }
```
Chama `get_proxima_etapa`. Retorna `null` se não houver próxima.

#### 3. Componente novo `MissingFieldsModal.tsx`

Modal genérico que recebe `(entidadeTipo, entityId, statusId, onComplete)`. Renderiza `DynamicFormBuilder` mostrando **só** os campos obrigatórios faltantes do status alvo. Após salvar, executa `onComplete()` que reativa a tentativa de mudança de status.

#### 4. Integração nos pontos de mudança de status

- `LeadProfileView.tsx` — Select de status: ao detectar missing, abrir modal em vez de toast.
- `LeadsKanbanView.tsx` — drag end: idem.
- `VendaProfileView.tsx` — `handleNextStatus` + ChevronSteps `onClick`: idem.
- `VendasKanbanView.tsx` — drag end: idem.

#### 5. "Dados da etapa" baseado em próxima etapa

- `VendaProfileView.tsx` (linhas 401-407): trocar `statusId={won.status_id}` por `statusId={proximaEtapaId}` resolvido via `useProximaEtapa('won', won.status_id)`. Header da aba mostra "Dados para avançar para: {nomeProximaEtapa}".
- Mesma lógica aplicável a `LeadProfileView`/futuros perfis de reunião.

#### 6. AdminFunil — adicionar `contrato` em `relatedEntityTypes` da aba Wons

Linha 486: incluir `"contrato"` para que admin possa exigir campos de contrato em status de venda.

---

### Arquivos alterados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/xxx.sql` | `lead_status.proxima_etapa`, RPC `get_proxima_etapa`, atributos de `contrato`, refactor das RPCs `get_etapa_dados`/`save_etapa_dados` para rotear por alias |
| `src/hooks/useProximaEtapa.ts` | **novo** — hook genérico |
| `src/components/shared/MissingFieldsModal.tsx` | **novo** — modal reutilizável |
| `src/lib/statusValidation.ts` | adicionar helper `getNextStatusOrShowModal` |
| `src/components/leads/LeadProfileView.tsx` | abrir modal em vez de toast |
| `src/components/leads/LeadsKanbanView.tsx` | abrir modal em vez de toast |
| `src/components/vendas/VendaProfileView.tsx` | abrir modal + "Dados da etapa" usa próxima etapa |
| `src/components/vendas/VendasKanbanView.tsx` | abrir modal em vez de toast |
| `src/pages/AdminFunil.tsx` | adicionar `"contrato"` em relatedEntityTypes da aba Wons |

