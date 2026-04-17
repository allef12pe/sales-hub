

## Sim, é totalmente possível — e dá pra deixar 100% dirigido por metadados

Hoje o `entidade_atributo` já tem `ui_control`, `lookup_config`, `cardinalidade`, `min_count`. O motor (`get_etapa_dados` + `DynamicFormBuilder`) já consome isso. Falta só **estender o vocabulário de metadados** para cobrir 4 dimensões novas: comportamento de upload, permissões por campo (ver/editar), comportamento de listas (modo "card collection" vs "form repeater"), e renderização "info-style" (label+valor+lápis) vs "form-style" (input editável).

Tudo isso vira colunas/JSONB em `entidade_atributo` + uma nova tabela `entidade_lista_config` para regras de coleções. Zero hardcode novo no React — só extensão do motor.

---

### O que muda no banco (1 migration)

**1. Estender `analytics.entidade_atributo`:**
```sql
ALTER TABLE analytics.entidade_atributo
  ADD COLUMN editavel        boolean NOT NULL DEFAULT true,
  ADD COLUMN visivel         boolean NOT NULL DEFAULT true,
  ADD COLUMN permissao_ver   text REFERENCES analytics.permissoes(permissao),
  ADD COLUMN permissao_editar text REFERENCES analytics.permissoes(permissao),
  ADD COLUMN render_config   jsonb NOT NULL DEFAULT '{}'::jsonb;
```

`render_config` é o JSONB livre que descreve o comportamento da UI. Exemplos por `ui_control`:

| `ui_control` | `render_config` |
|---|---|
| `file_upload` | `{"bucket":"comprovantes","accept":"image/*,application/pdf","max_mb":10,"path_template":"won-{entity_id}/{record_id}-{ts}-{filename}","store":"public_url"}` |
| `text` | `{"placeholder":"...","mask":"currency","prefix":"R$"}` |
| `select_lookup` | já existe em `lookup_config` — mantém compat |
| `link` (read-only) | `{"icon":"external","label_field":"link_pagamento"}` |

**2. Novo controle `file_upload`** — quando `ui_control='file_upload'`, o React não renderiza Input de texto: renderiza um botão "Anexar" que sobe para o bucket configurado e grava a URL no campo. Se já tem valor, mostra o link com ícone de remover/trocar.

**3. Nova tabela `analytics.entidade_lista_config`** (regras para coleções tipo Pagamentos):
```sql
CREATE TABLE analytics.entidade_lista_config (
  entidade_origem   text PRIMARY KEY,         -- ex: 'pagamento'
  modo_render       text NOT NULL DEFAULT 'form_repeater',
                                              -- 'form_repeater' = cards editáveis (atual)
                                              -- 'card_collection' = read-only com ações (estilo Informações Gerais)
  acoes             jsonb NOT NULL DEFAULT '[]',
                                              -- ex: [{"tipo":"upload","campo":"link_comprovante","label":"Anexar"},
                                              --      {"tipo":"delete","label":"Excluir"},
                                              --      {"tipo":"add","label":"Novo pagamento"}]
  campos_resumo     jsonb NOT NULL DEFAULT '[]',
                                              -- ordem dos campos exibidos no card resumo:
                                              -- ["forma_pagamento","valor_pagamento","parcelas"]
  badges            jsonb NOT NULL DEFAULT '[]'
                                              -- [{"campo":"pago","valor":true,"label":"Pago","variant":"success"},
                                              --  {"campo":"sinal","valor":true,"label":"Sinal"}]
);
```

**4. RPC `get_etapa_dados`** — incluir os campos novos (`editavel`, `visivel`, `permissao_ver`, `permissao_editar`, `render_config`) no payload de cada campo, e anexar `lista_config` no objeto `multi_group` (lookup em `entidade_lista_config` por `entidade_origem`).

**5. Nova RPC `get_render_metadata(p_entidade_tipo)`** (opcional, útil pra prefetch) — devolve metadata completa de uma entidade pra cache no front.

**6. Bucket `comprovantes` já existe e é público** ✅ — só vamos adicionar política RLS de INSERT/UPDATE pra `authenticated` se ainda não tiver.

---

### O que muda no frontend (motor genérico, zero hardcode por entidade)

**`src/components/shared/FieldRenderer.tsx`** (extrair do DynamicFormBuilder pra reuso):
- Novo case `file_upload` → componente `FileUploadField` que lê `render_config.bucket`, `accept`, `path_template`, faz upload pro Supabase Storage, grava URL no `onChange`. Mostra preview/link se já preenchido.
- Respeita `visivel` (não renderiza) e `editavel` (renderiza como `InfoField` read-only com lápis se tiver permissão, ou texto puro se não).
- Consulta `usePermissoes()` pra checar `permissao_ver`/`permissao_editar` — se não tem, esconde ou desabilita seguindo o padrão `PermissionButton`.

**`src/components/shared/EntityListRenderer.tsx`** (novo, genérico):
- Recebe `lista_config` + `registros` + `campos`.
- Se `modo_render='card_collection'` → renderiza cards estilo "Informações Gerais": mostra `campos_resumo` como texto, aplica `badges` condicionais, renderiza botões de `acoes` (upload, delete, add). Read-only nos campos.
- Se `modo_render='form_repeater'` → comportamento atual (cards com inputs editáveis).
- Ações tipo `upload` reusam o `FileUploadField`. Ação `delete` chama RPC genérica de soft-delete por `entidade_origem` + `id`.

**`DynamicFormBuilder.tsx`**: deixa de ter lógica de pagamento — só delega `multi_group` para `EntityListRenderer` passando `lista_config`. `VendaProfileView.tsx` na aba "Informações gerais" também passa a usar `EntityListRenderer` com `modo_render='card_collection'` — mesmo componente, configuração diferente vinda do banco.

---

### Como você usa depois (exemplos)

- **"Link pagamento vira botão de upload"**: 
  ```sql
  UPDATE analytics.entidade_atributo 
     SET ui_control='file_upload',
         render_config='{"bucket":"comprovantes","accept":"image/*,application/pdf","store":"public_url"}'
   WHERE entidade_tipo='pagamento' AND code='link_pagamento';
  ```
- **"Campo X só editável por quem tem `won.editar`"**:
  ```sql
  UPDATE analytics.entidade_atributo 
     SET permissao_editar='won.editar', editavel=true
   WHERE entidade_tipo='won' AND code='valor';
  ```
- **"Pagamentos no formulário renderizam estilo Informações Gerais"**:
  ```sql
  INSERT INTO analytics.entidade_lista_config (entidade_origem, modo_render, campos_resumo, badges, acoes)
  VALUES ('pagamento', 'card_collection',
    '["forma_pagamento","valor_pagamento","parcelas"]',
    '[{"campo":"pago","valor":true,"label":"Pago","variant":"success"}]',
    '[{"tipo":"upload","campo":"link_comprovante","label":"Anexar comprovante"},
      {"tipo":"delete","label":"Excluir"},
      {"tipo":"add","label":"Novo pagamento"}]');
  ```

---

### Arquivos alterados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/<novo>.sql` | ALTER em `entidade_atributo` + nova tabela `entidade_lista_config` + atualizar `get_etapa_dados` + políticas RLS de upload em `comprovantes` |
| `src/components/shared/FieldRenderer.tsx` | **Novo** — extrai renderização de campo único, adiciona `file_upload` e respeita permissões/visibilidade |
| `src/components/shared/FileUploadField.tsx` | **Novo** — botão upload genérico dirigido por `render_config` |
| `src/components/shared/EntityListRenderer.tsx` | **Novo** — renderiza coleções nos dois modos (form_repeater / card_collection) |
| `src/components/shared/DynamicFormBuilder.tsx` | Refatora pra delegar single→FieldRenderer e multi_group→EntityListRenderer |
| `src/components/vendas/VendaProfileView.tsx` | Substitui bloco hardcoded de pagamentos pelo `EntityListRenderer` lendo config do banco |
| `src/hooks/useStatusFormulario.ts` | Tipos novos: `editavel`, `visivel`, `permissao_*`, `render_config`, `lista_config` |
| `src/hooks/useFileUpload.ts` | **Novo** — hook genérico reusável para upload com `path_template` |

### Resultado

Adicionar um campo "subir contrato" amanhã em qualquer entidade = **1 INSERT + 1 UPDATE no banco**. Mudar pagamentos de "form" para "cards estilo info" = **1 UPDATE em `entidade_lista_config`**. Restringir edição de um campo = **1 UPDATE em `permissao_editar`**. O React vira motor puro de metadados.

