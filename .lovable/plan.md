## Evoluir o DynamicForm para um criador dinâmico de componentes UI com duas camadas declarativas

### Resposta direta

Sim, é possível fazer isso e faz sentido arquiteturalmente.

Mas a melhor prática não é criar um “JSON totalmente livre” que monta qualquer coisa sem restrição.  
A melhor prática é criar uma **DSL declarativa controlada** com blocos permitidos, tipagem forte e um runtime previsível.

Em outras palavras:

1. **Camada de comportamento de campo**
  - sabe qual atributo está sendo renderizado;
  - qual tipo de controle usar;
  - se pode ver;
  - se pode editar;
  - se é obrigatório;
  - se é readonly;
  - se pode upload/select/link/inline edit.
2. **Camada de composição de UI**
  - sabe como montar a interface;
  - em que ordem os blocos aparecem;
  - se um bloco é linha, card, formulário, label, botão, lista, seção;
  - se a interação é inline, modal, visual-only, create/edit;
  - quais campos entram em cada bloco.

Isso é exatamente a concatenação do plano antigo com seu ajuste novo.

---

## Arquitetura final proposta

### 1) Separar o sistema em 4 camadas

Para não misturar responsabilidade, o Dynamic UI deve ser dividido assim:

#### A. Fonte de dados

Define de onde vêm os registros:

- `etapa_dados` por entidade/status quando for formulário de etapa;
- `won_pagamentos` por `won_id` quando for lista de pagamentos;
- outras fontes futuras por chave declarativa.

Importante:

- a div de pagamentos da aba “Informações gerais” **não busca por statusId**;
- ela busca **todos os pagamentos não deletados do won**;
- o status só pode entrar, se necessário, para resolver metadados de campos, nunca para descobrir quais pagamentos existem.

#### B. Registro de campos

É o motor dos atributos:

- `code`
- `label`
- `dado_tipo`
- `ui_control`
- `render_config`
- `permissao_ver`
- `permissao_editar`
- `visivel`
- `editavel`
- `obrigatorio`

Essa camada continua sendo a fonte única de comportamento do campo.

#### C. Layout declarativo

É o “criador dinâmico de componente UI”.
Ele define blocos como:

- `field`
- `label`
- `button`
- `row`
- `stack`
- `grid`
- `card`
- `list`
- `form`
- `section`
- `modal_trigger`

#### D. Runtime/interação

Executa o layout:

- renderiza blocos;
- conecta ações;
- abre modal;
- salva inline;
- salva no modal;
- ou só exibe visualmente.

---

## 2) Modelo conceitual do criador dinâmico de UI

Em vez de o front receber só `groupCodes` e `summary`, ele deve poder receber algo conceitualmente assim:

```text
{
  id: "won_pagamentos_geral",
  entityType: "won",
  dataSource: {
    type: "won_pagamentos",
    filter: { by: "won_id", softDelete: true }
  },
  interaction: {
    mode: "modal_create_edit",
    submitMode: "none"
  },
  body: [
    {
      type: "section",
      title: "Pagamentos",
      children: [
        {
          type: "list",
          itemName: "pagamento",
          itemLayout: {
            type: "card",
            style: "inline",
            children: [
              { type: "field", campo: "forma_pagamento" },
              { type: "field", campo: "valor", label: "Valor" },
              { type: "field", campo: "parcelas", label: "Parcelas" },
              { type: "button", label: "Anexar comprovante", action: "upload:link_comprovante" }
            ],
            onClick: "open_modal"
          }
        }
      ]
    }
  ],
  modal: {
    mode: "form",
    fields: "all_visible"
  }
}
```

### Observação importante

O layout **não substitui** a regra do campo.

Ele só diz:

- “quero mostrar este campo aqui”;
- “quero este botão aqui”;
- “quero este card com este estilo”.

Depois disso, o motor de regras decide:

- o campo entra ou não;
- o botão aparece ou não;
- o botão é editável ou não;
- o campo vira readonly ou não.

---

## 3) Por que isso é melhor prática

Sim, essa abordagem é boa prática quando você precisa de múltiplas montagens da mesma entidade.

### Benefícios

- a mesma entidade pode ter várias views;
- o front escolhe por ID qual montagem usar;
- cards, formulários, linhas e modais deixam de ser hardcoded;
- o comportamento continua centralizado no motor de campo;
- a UI fica extensível sem duplicar componente por caso de uso.

### Cuidado importante

Não vou tratar isso como “page builder genérico infinito”.
Vou tratar como um **schema controlado de blocos permitidos**.

Ou seja:

- tipagem forte;
- blocos limitados;
- ações limitadas;
- sem expressão arbitrária no frontend;
- sem lógica solta dentro do JSON.

Isso mantém previsibilidade, segurança e manutenção.

---

## 4) Evolução do plano antigo para esse modelo novo

O plano anterior falava em layout declarativo para cards e grupos.  
Agora ele evolui para um nível acima: **layout declarativo de blocos de UI**.

### Antes

- layout escolhia `form_repeater` ou `card_collection`;
- summary, badges, actions.

### Agora

- layout escolhe blocos de composição completos;
- card, linha, label, botão, form, lista, seção, modal;
- inclusive o modo de interação da seção.

Isso incorpora o que você pediu:

- uma linha pode ser inline edit;
- uma linha pode abrir modal;
- um card pode ter campos, labels e botões;
- um form pode ter filhos com ações próprias;
- uma seção pode ser só visual;
- outra pode ser formulário;
- outra pode ser lista de cards clicáveis.

---

## 5) Regra específica para pagamentos na aba “Informações gerais”

Essa parte precisa ficar explícita no plano consolidado.

### Regra final

A div de pagamentos da aba geral deve ser uma instância declarativa com:

- `dataSource = won_pagamentos`
- filtro por `won_id`
- `deletado IS NOT TRUE`
- `interaction.mode = modal_create_edit`
- `submitMode = none`

### Resultado esperado

- renderiza todos os pagamentos ativos do won;
- não mostra botão global “Salvar” na div;
- a div funciona como coleção visual de cards;
- clicar no card abre o modal com o formulário;
- criar novo pagamento abre modal de criação;
- salvar acontece apenas dentro do modal.

---

## 6) Permissões continuam fora da montagem

O problema de `pago`, `validado` e `validado_motivo` entra aqui.

### Regra obrigatória

Mesmo que o layout diga para mostrar um campo dentro do card ou modal, ele só entra se o motor do campo permitir.

### Isso vale para:

- campo em card;
- campo em modal;
- badge;
- ação de upload;
- botão associado a campo;
- edição inline;
- formulário de criação.

### Resultado esperado

Se o usuário não pode ver/editar:

- `pago` não aparece;
- `validado` não aparece;
- `validado_motivo` não aparece;
- também não surgem como badge editável, toggle, resumo ou campo no modal.

---

## 7) Como modelar as ações do layout

As ações não devem ser strings soltas espalhadas.

### Estrutura proposta

Cada bloco pode declarar ações controladas, como:

- `open_modal`
- `save_form`
- `delete_record`
- `upload:<campo>`
- `edit_inline:<campo>`
- `navigate`
- `copy`
- `noop`

### Regra

A ação declarada passa por um resolvedor central:

1. a ação existe no schema;
2. o bloco permite essa ação;
3. se a ação depende de um campo, o campo existe;
4. o usuário pode ver;
5. o usuário pode editar, quando necessário;
6. o registro não está travado.

Assim, card e modal deixam de divergir.

---

## 8) Mudanças estruturais no banco

Como você escolheu configuração no banco, o plano consolidado precisa incluir isso.

### Nova estrutura

Criar uma tabela para “instâncias declarativas de UI”, algo como:

- `dynamic_ui_layout`
  - `id`
  - `code`
  - `label`
  - `entity_type`
  - `data_source_type`
  - `config jsonb`
  - `ativo`
  - `created_at`
  - `updated_at`

### O `config` deve guardar

- estrutura dos blocos;
- regras de interação;
- modal config;
- submitMode;
- source config;
- order;
- subset de fields;
- estilos visuais.

### RPCs necessárias

- buscar layout por `id` ou `code`;
- opcionalmente resolver `layout + fields + source metadata` num payload único.

---

## 9) Runtime novo no frontend

O `DynamicFormBuilder` deixa de ser só “um formulário por status”.

Ele passa a ser um **runtime de layout declarativo**.

### Responsabilidades novas

- carregar layout por ID/código;
- resolver a fonte de dados;
- resolver os metadados de campo;
- montar a árvore de blocos;
- renderizar field/label/button/card/form/list/section;
- respeitar interaction mode;
- mostrar botão salvar somente quando o layout mandar.

### Ele não faz

- regra de permissão do campo;
- regra hardcoded de pagamento;
- regra local diferente para card e modal.

---

## 10) Estrutura de componentes no frontend

### A. `fieldRuleUtils.ts`

Continua como motor único de comportamento:

- visibilidade;
- edição;
- obrigatoriedade;
- readonly;
- ações dependentes de campo.

### B. `FieldRenderer.tsx`

Continua como renderer atômico de campo.

### C. Novo resolvedor de layout

Uma camada para transformar JSON declarativo em “nós renderizáveis”:

- `resolveDynamicUiLayout`
- `resolveBlockTree`
- `resolveActionAvailability`

### D. `DynamicFormBuilder.tsx`

Passa a orquestrar:

- dados;
- layout;
- runtime;
- modal;
- submit.

### E. `EntityListRenderer.tsx`

Deixa de inventar card.
Vira renderer passivo de lista/card baseado na árvore de blocos.

### F. `EntityRecordModal.tsx`

Passa a renderizar o bloco/modal definido no layout.

---

## 11) Estratégia de implementação em etapas

### Etapa 1

Introduzir schema declarativo de blocos e tipagem forte no frontend.

### Etapa 2

Criar tabela/RPC de layouts no banco.

### Etapa 3

Fazer `DynamicFormBuilder` carregar layout por ID.

### Etapa 4

Separar `dataSource` de `fieldMetadataSource`.

### Etapa 5

Migrar a div “Pagamentos” dentro da aba "Informações Gerais" para esse novo runtime:

- sem save global;
- cards only;
- modal create/edit;
- dados vindos de `won_pagamentos`.

### Etapa 6

Endurecer permissão de `pago`, `validado`, `validado_motivo` no create/edit.

### Etapa 7

Migrar gradualmente outros usos do DynamicForm para o novo modelo.

---

## 12) Arquivos principais a ajustar

### Frontend

- `src/components/shared/DynamicFormBuilder.tsx`
- `src/components/shared/dynamicFormLayout.ts`
- novo resolvedor de blocos de UI compartilhado
- `src/components/shared/EntityListRenderer.tsx`
- `src/components/shared/EntityRecordModal.tsx`
- `src/components/shared/fieldRuleUtils.ts`
- `src/components/shared/FieldRenderer.tsx`
- `src/hooks/useStatusFormulario.ts`
- novo hook para buscar layout declarativo por ID
- `src/components/vendas/VendaProfileView.tsx`

### Supabase

- migration para tabela de layouts declarativos
- RPC de leitura por `id/code`
- possível RPC de resolução combinada

### Testes

- testes do resolvedor de layout;
- testes de actions;
- testes de permission gating;
- testes de pagamentos na aba geral sem submit global.

---

## Resultado esperado

- Você terá um criador dinâmico de componentes UI orientado por banco.
- O sistema ficará separado entre:
  - comportamento de campo;
  - composição visual;
  - origem de dados;
  - interação.
- A mesma entidade poderá ter várias montagens diferentes escolhidas por ID.
- Cards, linhas, formulários, labels e botões poderão ser montados declarativamente.
- A aba “Informações gerais” de pagamentos passará a buscar pagamentos por `won_id`, sem depender de status.
- Essa div será somente visual com cards clicáveis e modal de edição/criação.
- Não haverá botão global “Salvar” nessa div.
- Campos sem permissão como `pago`, `validado` e `validado_motivo` deixarão de aparecer e de ser editáveis.
- A arquitetura continuará desacoplada: o layout monta, o motor de campo governa o comportamento.