
## Ajuste do plano: usar a engine dinâmica já criada, sem criar fluxos paralelos

Você está certo. O ajuste correto não é inventar uma segunda arquitetura nem adicionar regras específicas para pagamentos.  
O caminho certo é **usar a engine de UI dinâmica que já foi criada** e corrigir apenas os pontos em que ela ainda está sendo contornada por fallback hardcoded.

---

## Diagnóstico do erro atual

Hoje a seção de pagamentos ainda falha por 3 motivos objetivos:

1. **`VendaProfileView` ainda resolve `paymentStatusId` com fallback de etapa**
   - isso reintroduz acoplamento com `statusId`;
   - contradiz a engine declarativa recém criada.

2. **`DynamicFormBuilder` ainda depende de `useEtapaDados(...)` como fonte obrigatória de campos**
   - então, mesmo com `dynamicLayoutCode="won_pagamentos_geral"` e `dataSourceType="won_pagamentos"`, a engine ainda trava se `campos` vier vazio;
   - por isso a div pode ficar sem renderizar nada.

3. **Há fallback hardcoded para pagamentos em `dynamicFormLayout.ts`**
   - `DEFAULT_PAYMENT_BLOCKS`;
   - isso também foge do que você definiu: a UI deve ser montada pelo `id/code` da div dinâmica no banco.

---

## Direção correta

### Regra principal
A div dinâmica deve ser resolvida assim:

1. receber o `dynamicLayoutCode`/id;
2. buscar esse layout no banco;
3. ler no layout:
   - fonte de dados;
   - entidade dos campos;
   - blocos a renderizar;
   - comportamento;
4. montar a UI usando o runtime já criado.

Sem heurística de etapa.  
Sem fallback especial de pagamento.  
Sem “se for pagamento faz X”.

---

## O que será ajustado

### 1) Remover o acoplamento com `paymentStatusId` em `VendaProfileView`
Na aba “Informações gerais”, a seção de pagamentos deve parar de calcular:
- `currentPaymentStatusId`
- `fallbackPaymentStatusId`
- `paymentStatusId`

A chamada deve ficar orientada somente por:
- `dynamicLayoutCode="won_pagamentos_geral"`
- `entityId={won.id}`

O comportamento da seção deve vir do layout salvo no banco, não do componente pai.

### Resultado esperado
`VendaProfileView` só instancia a div dinâmica.  
Quem decide como buscar, quais campos renderizar e como abrir modal é a engine.

---

## 2) Fazer `DynamicFormBuilder` usar o layout como fonte primária
Hoje ele faz isso na prática:
- busca layout;
- mas ainda usa `useEtapaDados(...)` como base obrigatória.

O ajuste é inverter a ordem de prioridade:

### Novo fluxo do builder
1. carrega `dynamicUiLayout`;
2. lê:
   - `data_source_type`
   - `field_metadata_source_type`
   - `field_metadata_entity_type`
   - `field_metadata_status_id`
   - `config`
3. resolve os campos conforme a origem declarada;
4. resolve os registros conforme a origem declarada;
5. monta as `sections` via runtime.

### Regra
Se o layout disser:
- `data_source_type = won_pagamentos`
- `field_metadata_source_type = entity_attributes`
- `field_metadata_entity_type = pagamento`

então o builder:
- busca os pagamentos do won;
- busca os atributos da entidade `pagamento`;
- monta o grupo usando esses atributos;
- renderiza com os blocos declarados no layout.

Sem depender de `useEtapaDados`.

---

## 3) Suportar `field_metadata_source_type = entity_attributes`
Essa é a peça que falta para a engine funcionar de forma desacoplada.

### O builder deve suportar duas origens declarativas de metadados
- `status_formulario`
- `entity_attributes`

### Para `entity_attributes`
Ele deve buscar os atributos da entidade indicada no layout e sintetizar um `EtapaDadosCampo` compatível com o runtime existente, algo no formato conceitual:

```text
{
  code: "pagamento",
  cardinalidade: "multi_group",
  entidade_origem: "pagamento",
  campos: [...atributos da entidade pagamento],
  registros: [...dados da fonte declarada],
  lista_config: null
}
```

Isso evita criar uma segunda engine e reaproveita:
- `resolveDynamicFormLayout`
- `EntityListRenderer`
- `EntityRecordModal`
- `fieldRuleUtils`

---

## 4) Parar de usar fallback hardcoded de pagamentos em `dynamicFormLayout.ts`
Hoje existe `DEFAULT_PAYMENT_BLOCKS` e `getDefaultBlocks("pagamento")`.

Isso deve ser removido ou rebaixado a fallback neutro, porque a montagem correta deve vir da configuração persistida no banco.

### Regra final
Para pagamentos na aba geral:
- os blocos devem vir de `dynamic_ui_layout.config`;
- não de constante fixa no frontend.

---

## 5) Usar a engine para renderizar exatamente os campos pedidos pela div dinâmica
A ideia correta que você descreveu é:

- olhar o id/código da div dinâmica;
- buscar no banco a configuração daquela div;
- ver quais campos ela pede;
- ver como montar;
- ver qual o comportamento;
- renderizar.

### Portanto a implementação deve respeitar:
- `layout.config.groups[grupo].blocks`
- `layout.config.groups[grupo].modal`
- `layout.config.interaction`
- `layout.config.submitMode`
- `layout.data_source_type`
- `layout.field_metadata_source_type`

Sem regras extras por entidade.

---

## 6) Corrigir a origem dos registros de pagamento dentro da engine
A fonte declarada `won_pagamentos` deve:
- buscar por `won_id = entityId`;
- filtrar `deletado IS NOT TRUE`;
- transformar os registros no shape esperado pelo runtime.

### Importante
O mapeamento dos campos precisa seguir os `code` reais da entidade de metadados.  
Se os atributos da entidade usam um code diferente do shape atual (`valor` vs `valor_pagamento`, por exemplo), o ajuste deve ser na normalização da engine, e não em regra local do componente.

---

## 7) Fazer o modal e os cards obedecerem apenas o motor de permissão já existente
Você também está certo aqui: não precisa inventar regra nova.

O que precisa é garantir que a engine use o que já existe:
- `resolveFieldRules`
- `resolveMultiGroupActionRules`
- `resolveMultiGroupRecordRules`

### Ajuste necessário
Hoje os campos `pago` e `validado` continuam aparecendo porque a montagem ainda está deixando esses campos entrarem no fluxo ou porque o metadata do banco não está chegando corretamente para a entidade usada pela div.

A correção deve seguir esta ordem:

1. garantir que o grupo sintético usa os atributos reais da entidade `pagamento`;
2. garantir que `EntityListRenderer` e `EntityRecordModal` só renderizam campos com `rules.shouldRender`;
3. garantir que badges/resumos/blocos também passem pelo mesmo filtro de permissão, quando o campo referenciado for restrito.

Sem adicionar permissão nova no frontend.  
A engine só precisa obedecer corretamente a permissão declarada.

---

## 8) Simplificar `VendaProfileView`
Depois do ajuste, essa parte deve ficar minimalista.

### A tela deve só montar a seção
Algo conceitualmente assim:

```text
<DynamicFormBuilder
  entidadeTipo="won"
  entityId={won.id}
  dynamicLayoutCode="won_pagamentos_geral"
/>
```

No máximo mantendo props genéricas de container visual, mas sem:
- resolver status de pagamento;
- definir manualmente `groupCodes`;
- definir manualmente `submitMode`;
- embutir layout inline da seção.

Se a configuração é do banco, a página não deve reescrever essa config em JSX.

---

## 9) Arquivos a ajustar
### Frontend
- `src/components/vendas/VendaProfileView.tsx`
- `src/components/shared/DynamicFormBuilder.tsx`
- `src/hooks/useStatusFormulario.ts`
- `src/components/shared/dynamicFormLayout.ts`
- `src/components/shared/EntityListRenderer.tsx`
- `src/components/shared/EntityRecordModal.tsx`
- `src/components/shared/dynamicFormBuilderUtils.ts`

### Banco
- garantir que o registro `dynamic_ui_layout.code = 'won_pagamentos_geral'` esteja preenchido com:
  - `data_source_type = 'won_pagamentos'`
  - `field_metadata_source_type = 'entity_attributes'`
  - `field_metadata_entity_type = 'pagamento'`
  - `config` com os blocos e comportamento da div

---

## 10) Implementação em etapas, sem overengineering

### Etapa 1
Remover da `VendaProfileView` toda a lógica de `paymentStatusId` e o layout inline hardcoded.

### Etapa 2
Adicionar no hook/runtime suporte real a `field_metadata_source_type = entity_attributes`.

### Etapa 3
No `DynamicFormBuilder`, montar o grupo dinamicamente a partir:
- do layout do banco;
- dos atributos da entidade;
- da fonte de dados declarada.

### Etapa 4
Fazer `resolveDynamicFormLayout` usar apenas os blocos do layout vindo do banco para essa div.

### Etapa 5
Garantir que cards, modal e ações passem sempre pelo motor de permissão já existente.

### Etapa 6
Validar que:
- os pagamentos aparecem;
- o botão global salvar não aparece;
- editar/criar continua no modal;
- `pago` e `validado` somem para quem não tem permissão.

---

## Resultado esperado
- A seção de pagamentos passa a ser renderizada pela engine dinâmica já criada.
- A página deixa de decidir comportamento de pagamento manualmente.
- O `statusId` sai completamente dessa div.
- O layout da seção vem do banco, via id/código da div dinâmica.
- Os registros vêm da fonte declarada (`won_pagamentos`).
- Os campos vêm da origem declarada (`entity_attributes`).
- Os cards e o modal obedecem o mesmo motor de permissão já existente.
- O sistema fica mais desacoplado e mais simples, sem fallback específico e sem overengineering.
