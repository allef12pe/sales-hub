

## Ajuste: sem auto-save, corrigir persistência no Salvar

Mantenho o fluxo onde o usuário clica em **Salvar** para persistir tudo (incluindo o link do comprovante). O bug real é que o link **chega no state** mas se perde no caminho até o banco.

## Diagnóstico real do "Salvar não persiste link_pagamento"

Investiguei o pipeline ponta-a-ponta:

1. `FileUploadField.onChange(url)` → chama `onUpdateField(idx, "link_pagamento", url)` no `EntityListRenderer` ✅
2. `updateGroupField` no `DynamicFormBuilder` atualiza `groupValues[grupo.code][idx].valores.link_pagamento = url` ✅
3. Usuário clica **Salvar** → `handleSave` monta `payload[grupo.code] = registros.map(...)` ✅
4. `useSaveEtapaDados.mutate(payload)` → RPC `save_etapa_dados` recebe os valores ✅
5. **Aqui mora o bug:** dentro do RPC, no UPDATE de registro multi_group existente, o loop itera só pelos campos que **vieram com valor não-null E não-vazio**. Mas se o registro tem `link_pagamento` mas outros campos obrigatórios chegam vazios (`""`), o `RAISE EXCEPTION` que adicionamos na migration anterior **aborta a transação inteira** — incluindo o link que seria salvo.

Em outras palavras: o "RAISE" que ajudamos a tornar visível agora está **bloqueando saves parciais**. O usuário anexa o comprovante num registro existente, clica salvar, e como `parcelas` ou outro campo numeric vai como `''`, o cast falha e nada é gravado.

## Correção (1 migration)

Reescrever o trecho de UPDATE de registro multi_group existente em `public.save_etapa_dados`:

1. **Tratar `''` como NULL antes do cast**, igual já fizemos no path single. Hoje `NULLIF($1,'')::numeric` foi aplicado só em alguns paths, não em todos. Garantir em todos: single + multi_group INSERT + multi_group UPDATE.
2. **Não falhar a transação inteira por causa de um único campo problemático**: envolver o EXECUTE de cada campo individual num bloco `BEGIN/EXCEPTION WHEN OTHERS THEN RAISE NOTICE ... END;` — assim o link salva mesmo que outro campo dê erro de tipo. O usuário vê NOTICE no log mas o save segue.
3. **Logar via `RAISE NOTICE` qual campo falhou** (sem abortar) para debugging futuro.

## Arquivos alterados

| Arquivo | Mudança |
|---|---|
| `supabase/migrations/<novo>.sql` | Reescrever `public.save_etapa_dados`: aplicar `NULLIF($1,'')::tipo` em **todos** os paths (single, multi_group INSERT, multi_group UPDATE); envolver UPDATE de cada campo num `BEGIN/EXCEPTION WHEN OTHERS THEN RAISE NOTICE END` para isolar falhas por campo. |
| `supabase/migrations/<novo>.sql` (mesmo arquivo) | UPDATE em `analytics.entidade_atributo` ativando `display_mode: "inline_edit"` para campos do form de `won` e `pagamento`. |
| `supabase/migrations/<novo>.sql` (mesmo arquivo) | UPDATE em `analytics.entidade_lista_config` para `pagamento` setando `campos_resumo = [{"campo":"forma_pagamento"},{"campo":"valor_pagamento"},{"campo":"parcelas","prefix":"Parcelas: "}]`. |

**Sem mudança em código frontend.** O `EntityListRenderer`, `FieldRenderer` e `DynamicFormBuilder` já estão corretos para o fluxo "clica em Salvar".

## Como você usa daqui pra frente (metadados)

| Quero que… | SQL |
|---|---|
| Campo X vire inline edit (label + valor + lápis) | `UPDATE analytics.entidade_atributo SET render_config = COALESCE(render_config,'{}') \|\| '{"display_mode":"inline_edit"}' WHERE entidade_tipo='X' AND code='Y';` |
| Campo X volte ao input direto | `UPDATE analytics.entidade_atributo SET render_config = render_config - 'display_mode' WHERE …;` |
| Mudar prefixo do resumo | edite o objeto em `entidade_lista_config.campos_resumo`, ex.: `{"campo":"parcelas","prefix":"Parcelas: "}` |
| Adicionar badge novo no card | `UPDATE entidade_lista_config SET badges = badges \|\| '[{"campo":"X","valor":"true","label":"Y","variant":"success"}]'` |

## Por que dessa vez resolve

Você clica Salvar → mesmo se `parcelas` vier vazio e quebrar o cast pra smallint, o `link_pagamento` é gravado num bloco isolado. Sem auto-save, sem mudança de UX. Só o RPC ficando resiliente a campos parciais.

