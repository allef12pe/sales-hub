

## Diagnóstico dos 3 problemas

### Problema 1 — Anexar comprovante sobe arquivo, mas não salva o link

**Causa raiz:** Em `public.save_etapa_dados`, no path de INSERT de novos registros do `multi_group` (linhas 115-145), há um `EXCEPTION WHEN OTHERS THEN NULL` que **engole silenciosamente qualquer erro** do INSERT inteiro. Se o registro tem outras colunas vazias/inválidas (ex.: `parcelas` em branco para coluna `smallint`, ou um boolean com string inesperada), o INSERT falha e o `link_pagamento` se perde junto.

Além disso, o INSERT usa `quote_literal(v_field_value)` direto, sem cast por `data_type` (diferente do UPDATE path que já tem isso). Então `'5000'` vira texto literal e bate em `numeric` por coerção implícita, mas `''` (string vazia) num campo numeric quebra.

**Correção:**
1. Aplicar a mesma lógica de cast por `information_schema.columns.data_type` que já existe no UPDATE path, dentro do INSERT path.
2. Trocar `EXCEPTION WHEN OTHERS NULL` por `EXCEPTION WHEN OTHERS THEN RAISE NOTICE` + re-raise pra erro aparecer no toast.
3. Tratar `''` → `NULL` antes de quotar.

### Problema 2 — Modo "label + valor + lápis" para campos editáveis

**Hoje:** `FieldRenderer` só conhece dois modos: editável (input) e readonly (somente texto, sem botão de editar). Falta um terceiro: **"display com lápis"** = mostra valor formatado, ícone de lápis abre o input inline.

**Como ativar via metadados (após implementação):**
- Novo valor em `entidade_atributo.render_config`: `{"display_mode": "inline_edit"}` 
- Quando setado, `FieldRenderer` renderiza modo "label + valor + botão lápis"; ao clicar lápis vira input + botões "Salvar/Cancelar" inline.
- Sem `display_mode` (ou `"form"`) → comportamento atual (input direto).

**Como você usa depois:**
```sql
UPDATE analytics.entidade_atributo
   SET render_config = render_config || '{"display_mode":"inline_edit"}'::jsonb
 WHERE entidade_tipo = 'won' AND code IN ('valor','data_won','closer_id');
```
Para reverter para input direto, basta remover a chave (ou `'{"display_mode":"form"}'`).

### Problema 3 — Badge à esquerda do "Anexar comprovante" + "Parcelas: 1" no resumo

**Hoje:** No `EntityListRenderer` modo `card_collection`:
- Badges são renderizados **abaixo** do resumo (linha 197-203). Você quer **à esquerda** do botão de upload.
- Campos do resumo aparecem como `cartao · R$ 5.000,00 · 1` (sem rótulo "Parcelas:"). Você quer `Parcelas: 1`.

**Mudanças no motor (sem hardcode):**
1. Mover renderização de `badges` para a coluna direita (junto do botão upload), mantendo `campos_resumo` na esquerda.
2. Estender `lista_config.campos_resumo` para suportar 2 formatos:
   - `"parcelas"` (string atual) → mostra só o valor
   - `{"campo":"parcelas","prefix":"Parcelas: "}` ou `{"campo":"parcelas","label":"Parcelas"}` → mostra `Parcelas: 1`
3. Tipo `ListaConfigCampoResumo` no TS aceita `string | { campo, prefix?, suffix?, label? }`.

**Como você usa depois:**
```sql
UPDATE analytics.entidade_lista_config
   SET campos_resumo = '[
     "forma_pagamento",
     "valor_pagamento",
     {"campo":"parcelas","prefix":"Parcelas: "}
   ]'::jsonb
 WHERE entidade_origem = 'pagamento';
```
Os badges (Pago/Sinal/Validado) automaticamente aparecerão à esquerda do botão "Anexar comprovante" — sem nenhuma mudança SQL necessária além disso.

---

## Arquivos alterados

| Arquivo | Mudança |
|---|---|
| `supabase/migrations/<novo>.sql` | Reescrever `save_etapa_dados`: cast por `data_type` no INSERT path; tratar `''` → NULL; trocar `WHEN OTHERS NULL` por re-raise com `RAISE EXCEPTION`. Bonus: `UPDATE analytics.entidade_lista_config` setando `campos_resumo` com `{"campo":"parcelas","prefix":"Parcelas: "}` como exemplo já aplicado. |
| `src/hooks/useStatusFormulario.ts` | Tipo `ListaConfigCampoResumo = string \| { campo: string; prefix?: string; suffix?: string; label?: string }`; ajustar `ListaConfig.campos_resumo`. |
| `src/components/shared/EntityListRenderer.tsx` | (a) Mover badges pra coluna direita ao lado do upload. (b) `formatResumo` aceita o novo formato objeto e prepende `prefix`/`label`. |
| `src/components/shared/FieldRenderer.tsx` | Novo modo `inline_edit` lido de `render_config.display_mode`: renderiza display + botão lápis; ao clicar abre input inline com Salvar/Cancelar. |

## Como vai ficar (visual do card de pagamento)

```text
┌──────────────────────────────────────────────────────────────────────┐
│  cartao · R$ 5.000,00 · Parcelas: 1     [Pago] [Sinal] 📎 Anexar  🗑 │
└──────────────────────────────────────────────────────────────────────┘
```

## Por que dessa vez resolve o upload

- Hoje, o INSERT silencioso engole erros de tipo. Com cast dinâmico + erro propagado, ou (a) salva certo, ou (b) você vê o erro real no toast e ajusta.
- Para registros já existentes (id != null), o UPDATE path **já está correto** — o link vai pro banco. O bug é só no caminho INSERT (registro novo + anexar antes de salvar outros campos obrigatórios).

