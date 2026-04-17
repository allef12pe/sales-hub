

## Diagnóstico: por que os 3 problemas acontecem

Tudo se resume a **uma única lacuna de modelagem**: a tabela `entidade_atributo` descreve *onde o dado mora*, mas não descreve *como ele se comporta na UI*. Hoje o tipo `enum` significa "use as opções estáticas em `entidade_atributo_opcao`". Não existe forma de dizer "as opções vêm dinamicamente da tabela `usuarios` filtrando por função = SDR".

### Problema 1 — pede campos já preenchidos
`getMissingRequiredFields` filtra com `!campo.valor.trim()`. Se a RPC `get_etapa_dados` retornar `null` para um campo que **existe** no banco (ex: `closer_id` está preenchido em `wons_novo`, mas o roteamento na RPC volta `null` porque não bate exatamente), o campo aparece como faltante. Hoje o roteamento é por `entidade_origem` (string), e qualquer descasamento devolve `null` silenciosamente (bloco `EXCEPTION WHEN undefined_column`).

### Problema 2 — selects sem opções
Campos como `closer_id`, `sdr_id`, `produto_id` estão cadastrados como `dado_tipo='enum'`, mas `entidade_atributo_opcao` está **vazio** para eles (confirmado: 0 linhas). O `DynamicFormBuilder` renderiza `<Select>` sem itens. Esses campos não são enums — são **lookups** (FK para outra tabela).

### Problema 3 — pagamentos múltiplos
A RPC força `LIMIT 1` em `wons_pagamento`. O modelo de "1 status → N campos escalares" não suporta "1 venda → N pagamentos, cada um com seus próprios campos faltantes".

---

## Arquitetura proposta: motor genérico orientado a metadados

A ideia é estender o schema para que **toda regra de UI/validação venha do banco**, e a RPC + componente React sejam puros interpretadores.

### 1. Estender `entidade_atributo` com 3 colunas novas

| Coluna | Tipo | Significado |
|---|---|---|
| `ui_control` | text | Como renderizar: `text`, `number`, `date`, `boolean`, `textarea`, `select_static`, `select_lookup`, `select_multi`, `multi_row` |
| `lookup_config` | jsonb | Para `select_lookup`: `{source: "usuarios", value_col: "id", label_col: "nome", filter: {funcao: "CLOSER", ativo: true}, order_by: "nome"}` |
| `cardinalidade` | text | `single` (1 valor) ou `multi` (N linhas — usado p/ pagamentos) |

`dado_tipo` continua existindo (tipo do dado físico: text/numeric/bool), mas `ui_control` passa a comandar a UI. Migração de compatibilidade: `dado_tipo='enum' AND lookup_config IS NULL` → `ui_control='select_static'`; demais → mapeamento direto.

### 2. RPC genérica nova: `get_lookup_options(p_atributo_id)`

Lê `lookup_config`, monta dinamicamente um `SELECT value, label FROM <source> WHERE <filter> ORDER BY <order_by>` (com whitelist de tabelas permitidas via `entidade_tipo` registrado), retorna `[{valor, label}]`. **Uma só função serve closer, sdr, produto, forma_pagamento, qualquer FK futura.**

Whitelist inicial das fontes permitidas (lida de `entidade_tipo`): `usuarios`, `produto`, `time`, `entidade_atributo_opcao` etc. — o admin nunca digita SQL.

### 3. Refatorar `get_etapa_dados`

- **Roteamento por alias do `sql_expression`** (já planejado, mas reforçado): `lf.` → leads_formulario, `w.` → wons_novo, `cl.` → cliente, `pg.` → wons_pagamento, `lp.` → lead_perfil, `ct.` → contrato. Isso **resolve o Problema 1 do `lead_nome`** (id 52 com `lf.nome` lê de `leads_formulario` mesmo sendo `entidade_tipo='won'`).
- **Cardinalidade `multi`**: em vez de `LIMIT 1`, retorna **array de linhas** (`rows: [{pagamento_id, link, pago, validado, ...}]`). Para missing-required: campo é "faltante" se **alguma** linha não atende OU se existe `min_count` configurado e há menos linhas.
- **Fallback de fonte**: se `sql_expression` aponta `w.closer_id` e o valor é não-nulo, **não** marca como faltante mesmo que o usuário ainda não tenha "salvo via formulário".

### 4. RPC `save_etapa_dados` ganha suporte a multi-row

Payload passa a aceitar `{campo_simples: "v", pagamentos: [{id?, link, pago, ...}, ...]}`. Para `cardinalidade='multi'` da entidade `pagamento`, faz upsert por linha (insert se sem id, update se com id).

### 5. Frontend: `DynamicFormBuilder` vira um interpretador

- Novo hook `useLookupOptions(atributoId)` — chama `get_lookup_options`, cacheia 5min.
- `FieldRenderer` ganha branches para `select_lookup` (busca via hook), `multi_row` (renderiza lista de subformulários com botão "Adicionar pagamento").
- Pré-preenchimento: se `valor` já vem da RPC, o campo aparece preenchido e **não** entra na lista de "faltantes" mesmo sendo obrigatório (só entra se vazio).
- `getMissingRequiredFields` passa a considerar arrays/multi-row corretamente.

### 6. Configuração via Admin (sem código novo)

No `AdminFunil` → editor de status, ao adicionar campo, o admin escolhe:
- Atributo (lista de `entidade_atributo`)
- Se for novo lookup: escolher `source` (dropdown de entidades permitidas), `value_col`, `label_col`, e filtros simples (key/value JSON). Salvo em `lookup_config`.

Para criar atributo novo (ex: `forma_pagamento`), admin cadastra em uma nova mini-UI "Atributos" (ou direto via SQL inicialmente). **Sem hardcode no React.**

---

## Resumo das mudanças

### Migração SQL
1. `ALTER TABLE entidade_atributo ADD COLUMN ui_control text, lookup_config jsonb, cardinalidade text DEFAULT 'single', min_count int DEFAULT 0`.
2. Backfill: mapear `dado_tipo` existente → `ui_control` correspondente.
3. Configurar `lookup_config` para os 4 atributos quebrados hoje:
   - `closer_id` (54) → `{source:'usuarios', value:'id', label:'nome', filter:{funcao:'CLOSER'}}`
   - `sdr_id` (55) → idem com `funcao:'SDR'`
   - `produto_id` (58) → `{source:'produto', value:'id', label:'nome'}`
   - Criar atributo `forma_pagamento` em `pagamento` com `lookup_config` apontando para tabela de formas (ou enum estático se preferir).
4. Marcar `entidade_atributo` da `pagamento` com `cardinalidade='multi'` (todos os 4 atributos pg.*).
5. Nova RPC `get_lookup_options(p_atributo_id bigint)`.
6. Reescrever `get_etapa_dados` (roteamento por alias + suporte multi-row + não marca faltante se valor existe na fonte).
7. Reescrever `save_etapa_dados` (upsert por linha em multi-row).

### Frontend
- `src/hooks/useLookupOptions.ts` (novo)
- `src/components/shared/DynamicFormBuilder.tsx` (refactor: novo branch `select_lookup`, novo branch `multi_row`)
- `src/lib/statusValidation.ts` (considerar multi-row e min_count)
- `src/pages/AdminFunil.tsx` (editor opcional de `lookup_config` ao adicionar campo — pode ficar para fase 2; fase 1 só configurar via SQL)

### Arquivos alterados

| Arquivo | Ação |
|---|---|
| `supabase/migrations/xxx.sql` | ALTER + backfill + lookup_config dos campos quebrados + RPCs reescritas |
| `src/hooks/useLookupOptions.ts` | **novo** |
| `src/components/shared/DynamicFormBuilder.tsx` | refactor — interpreta `ui_control` e `cardinalidade` |
| `src/hooks/useStatusFormulario.ts` | tipo `EtapaDadosCampo` ganha `ui_control`, `lookup_config`, `cardinalidade`, `rows?` |
| `src/lib/statusValidation.ts` | validação de multi-row e min_count |

### O que esse padrão te dá

- Adicionar um novo campo "vendedor parceiro" amanhã = **1 INSERT** em `entidade_atributo` + 1 INSERT em `status_formulario_campo`. Zero código.
- Reusar para reuniões, leads, contratos, qualquer entidade nova = **zero código**.
- O motor (RPCs + DynamicFormBuilder) nunca mais precisa mudar para regras de negócio novas — só para tipos de UI realmente novos (ex: upload de arquivo).

