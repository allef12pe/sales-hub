

## Plano: agrupar multi-row por registro, criar `get_proxima_etapa`, e estilização visual

### Diagnóstico

**Problema 1 — pagamentos desagrupados.** O modelo atual trata cada atributo `pg.*` como uma coleção independente de N linhas. Resultado: "Link Pagamento [+ Add]", "Forma Pagamento [+ Add]", cada um com sua própria contagem. O correto é tratar **`pagamento` como uma entidade-filha** com N **registros**, cada registro tendo M colunas (forma, valor, link, etc.) — agrupados por `pagamento.id`.

**Problema 2 — `get_proxima_etapa` não existe.** O hook `useProximaEtapa` chama `public.get_proxima_etapa(p_entidade_tipo, p_status_id)`, mas a função nunca foi criada (PGRST202 confirmado via `pg_proc`).

**Problema 3 — feedback visual.** Sem estilização condicional para campos preenchidos vs. faltantes obrigatórios.

**Bônus encontrado.** Existe uma `analytics.get_etapa_dados` legada (sem suporte a multi-row/alias) duplicada da `public.get_etapa_dados`. Vou dropar a legada para evitar ambiguidade futura.

---

### Mudanças

#### 1. Banco — agrupar multi por registro pai

Refatorar `public.get_etapa_dados` para que campos `cardinalidade='multi'` da mesma `entidade_tipo` (ex: todos os `pg.*`) sejam **agregados por linha do pai**, retornando uma estrutura nova:

```jsonb
{
  "code": "__group_pagamento__",
  "label": "Pagamentos",
  "entidade_origem": "pagamento",
  "cardinalidade": "multi_group",
  "min_count": 1,
  "campos": [ {code:"forma_pagamento",...}, {code:"valor_pagamento",...}, ... ],
  "registros": [
    { "id": 10, "valores": {"forma_pagamento":"boleto","valor_pagamento":"500","link_pagamento":null,...} },
    { "id": 11, "valores": {"forma_pagamento":"cartao","valor_pagamento":"800",...} }
  ]
}
```

A RPC detecta no laço quais campos compartilham `entidade_origem` + `cardinalidade='multi'` e os agrega num único item de grupo (em vez de emitir N itens separados). Campos `single` continuam idênticos.

Refatorar `public.save_etapa_dados` para aceitar `__group_pagamento__: [{id?, valores:{...}}, ...]` e fazer upsert por linha (insert se sem id, update por id). Soft-delete linhas removidas (marca `deletado=true`).

Criar `public.get_proxima_etapa(p_entidade_tipo text, p_status_id bigint) RETURNS bigint` lendo `proxima_etapa` da tabela apropriada (`wons_status` / `lead_status` / `reuniao_status`).

Dropar `analytics.get_etapa_dados` legada.

#### 2. Frontend — `DynamicFormBuilder.tsx`

- Novo branch `cardinalidade === 'multi_group'`: renderiza um card "Pagamento N" para cada registro, com botão "Adicionar pagamento" e "Remover". Dentro de cada card, itera `grupo.campos` e renderiza usando `FieldRenderer` lendo de `registro.valores[code]`.
- Estado interno: substituir `multiValues` (por code) por `groupValues: Record<groupKey, {id?, valores: Record<string,string>}[]>`.
- Validação: registro válido só se TODOS os campos obrigatórios do grupo estiverem preenchidos. `min_count` aplicado ao número de registros.

#### 3. Frontend — feedback visual

No `FieldRenderer` e `SubFieldRenderer`, aceitar prop `state: 'filled' | 'missing' | 'optional'`:
- `filled` (tem valor) → `border-yellow-500/60`
- `missing` (obrigatório vazio) → `border-destructive`
- `optional` (vazio mas não obrigatório) → borda padrão

Aplicar a Input/Textarea/SelectTrigger/Switch wrapper. Calcular `state` no pai com base em `valor` + `obrigatorio`.

#### 4. `statusValidation.ts`

Atualizar `getMissingRequiredFields` para entender o novo formato `multi_group`: campo "faltante" se `registros.length < min_count` ou se algum registro tem campo obrigatório vazio.

---

### Arquivos alterados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/<novo>.sql` | Refatorar `public.get_etapa_dados` (agrupamento multi_group), `public.save_etapa_dados` (upsert por registro), criar `public.get_proxima_etapa`, drop `analytics.get_etapa_dados` legada |
| `src/hooks/useStatusFormulario.ts` | Tipo `EtapaDadosCampo` ganha variante `multi_group` com `campos[]` e `registros[]` |
| `src/components/shared/DynamicFormBuilder.tsx` | Novo branch `multi_group` (card por registro), estado `groupValues`, props `state` para borda condicional |
| `src/lib/statusValidation.ts` | Validação do novo formato `multi_group` |

### O que isso preserva

- O motor continua 100% genérico: qualquer entidade-filha futura (ex: `contato_extra`, `anexo`) só precisa cadastrar atributos com `cardinalidade='multi'` e mesma `entidade_tipo` — agrupamento é automático.
- Configuração permanece em metadados, sem código novo por entidade.

