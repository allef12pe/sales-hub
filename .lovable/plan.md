
## Ajustar a arquitetura do formulário dinâmico para desacoplar montagem x regras de campo

### Objetivo arquitetural
Separar claramente duas responsabilidades:

1. **DynamicFormBuilder = composição do formulário**
   - decide quais blocos entram na view;
   - em que ordem aparecem;
   - se campos single ficam agrupados por entidade;
   - quais `multi_group` entram;
   - quais seções/cards/modais a view quer exibir.

2. **Motor de regras de campo = comportamento do campo**
   - decide se o campo aparece ou não;
   - se fica read-only ou editável;
   - se usa inline edit, form normal, file upload, link, select etc.;
   - se é obrigatório efetivo;
   - se deve aparecer como exceção por pendência sem permissão.

A montagem do formulário não deve carregar regra de visibilidade por campo. A view escolhe a estrutura; cada campo resolve sozinho sua renderização com base em metadata + permissão.

---

## 1) Transformar o DynamicFormBuilder em um orquestrador de layout
Hoje o `DynamicFormBuilder` ainda mistura:
- seleção do que renderizar;
- agrupamento;
- parte da regra de exibição;
- e comportamento específico de pagamentos em algumas views.

### Ajuste
Vou refatorar o componente para receber uma **configuração de montagem**, por exemplo:
- quais campos single entram;
- quais grupos `multi_group` entram;
- se a view quer mostrar apenas pagamentos;
- se os singles ficam agrupados por `entidade_origem` ou em uma seção única;
- ordem das seções.

### Resultado esperado
Cada tela poderá montar seu formulário sem alterar a regra interna dos campos.

Exemplo conceitual:
```text
VendaProfileView
└── usa DynamicFormBuilder com layout:
    - somente grupo: pagamento

Aba "próxima etapa"
└── usa DynamicFormBuilder com layout:
    - singles agrupados por entidade
    - todos os multi_group relevantes
```

---

## 2) Criar uma camada separada de “layout do formulário”
Em vez de acoplar filtros como `visibleGroupCodes` diretamente à lógica de renderização, vou introduzir uma camada explícita de layout/composição.

### Essa camada deve permitir definir por view:
- `includeSingleFields`
- `includeMultiGroups`
- `singleFieldCodes`
- `groupCodes`
- `groupByEntity`
- `sectionOrder`
- labels opcionais por seção
- modo visual (`inline`, `card`, etc.) sem mudar a regra dos campos

### Regra importante
Se a view incluir um campo/grupo na estrutura, **isso não garante renderização final**. O campo ainda passa pelo motor de regras e pode:
- aparecer editável;
- aparecer read-only;
- não aparecer;
- aparecer como pendência restrita.

Isso atende exatamente o que você pediu: a view define a estrutura, e o campo decide sozinho se mostra ou não.

---

## 3) Manter e fortalecer o motor independente de regras por campo
A lógica central atual em `fieldRuleUtils.ts` já aponta para esse caminho. Vou consolidá-la como a única fonte de verdade para comportamento do campo.

### Essa camada continuará sendo responsável por:
- `canSee`
- `canEdit`
- `shouldRender`
- `required`
- `missing`
- `showRestrictedMissing`
- helper text de restrição

### E passará a ser usada de forma idêntica em:
- `FieldRenderer`
- `EntityRecordModal`
- `EntityListRenderer`
- `DynamicFormBuilder` apenas como filtro final visual
- `dynamicFormBuilderUtils`
- `statusValidation`
- `MissingFieldsModal`

### Regra principal
A view nunca precisará “saber” se um campo pode ou não aparecer. Ela apenas pede a montagem. O motor de campo resolve.

---

## 4) Corrigir a aba de pagamentos com essa nova arquitetura
Hoje a aba “Pagamentos” em `VendaProfileView` está usando o builder inteiro e por isso renderiza mais do que deveria.

### Ajuste
Com a nova camada de layout:
- a aba “Pagamentos” vai montar apenas o grupo `pagamento`;
- não renderizará singles do `won`;
- não renderizará outros `multi_group`.

### Benefício
Esse ajuste deixa de ser um hack local em `VendaProfileView` e passa a ser um uso natural da arquitetura:
- a view define “quero só pagamentos”;
- o builder monta só isso;
- os campos internos continuam obedecendo metadata e permissões sem mudanças adicionais.

---

## 5) Sincronizar card e modal pelo mesmo motor de campo
O problema do “Anexar” aparecer no card mas não no modal mostra que hoje há divergência entre:
- composição/lista de registros;
- renderização do campo dentro do modal;
- ações rápidas do card.

### Ajuste
Vou separar também uma camada de regras de registro `multi_group`, para que card e modal usem a mesma decisão.

### Essa camada deve responder:
- o registro pode ser aberto?
- abre em edição ou somente leitura?
- o campo de upload pode aparecer no card?
- o mesmo campo aparecerá no modal?
- `lock_edit` bloqueia tudo ou só parte?
- permissões e metadata permitem anexar?

### Resultado esperado
Se o modal não pode editar o comprovante, o card também não mostra ação de anexar.
Se o metadata permitir anexar, os dois mostram.

---

## 6) Fazer o modal respeitar o metadata do campo, sem redefinir comportamento
Hoje o `EntityRecordModal` ainda recalcula e força partes do comportamento.

### Ajuste
Vou deixar o modal apenas como container de registro:
- carrega valores;
- organiza o grid;
- delega renderização ao `FieldRenderer`;
- usa o mesmo `permissionContext`;
- não “reescreve” regra de editabilidade além do necessário para modo leitura global.

### Resultado esperado
O mesmo campo terá o mesmo comportamento:
- na lista/card;
- no modal;
- no formulário principal;
- na validação de pendências.

---

## 7) Aplicar o mesmo desacoplamento na validação
A validação também precisa seguir essa arquitetura.

### Ajuste
`validateEtapaPayload` e `getMissingRequiredFields` vão continuar separados da montagem do formulário e depender apenas de:
- metadata do campo;
- valor atual;
- contexto de permissão;
- contexto do registro (novo/existente, pending file, hide_on_create etc.).

### Benefício
Mesmo que uma view monte o formulário de forma diferente, a regra de obrigatório continua consistente.

---

## 8) Estrutura técnica proposta
### Componentes / camadas
- `DynamicFormBuilder`
  - recebe dados + layout config
  - monta seções e grupos
  - não decide regra de campo

- `fieldRuleUtils`
  - fonte única de visibilidade, edição, obrigatoriedade e exceções

- nova camada de layout/composição
  - filtra e ordena campos/grupos para cada view

- nova camada de regras de registro `multi_group`
  - sincroniza card, modal e ações rápidas

- `FieldRenderer`
  - renderiza o campo conforme metadata + rules resolvidas

### Consequência prática
A customização de uma view será declarativa:
```text
esta view quer:
- só pagamentos
- ou só singles do won
- ou grupos A e B
- ou agrupamento por entidade
```

E não exigirá mexer nas regras internas de visibilidade dos campos.

---

## 9) Arquivos principais a ajustar
- `src/components/shared/DynamicFormBuilder.tsx`
- `src/components/shared/fieldRuleUtils.ts`
- `src/components/shared/EntityListRenderer.tsx`
- `src/components/shared/EntityRecordModal.tsx`
- `src/components/shared/FieldRenderer.tsx`
- `src/components/shared/dynamicFormBuilderUtils.ts`
- `src/components/vendas/VendaProfileView.tsx`
- `src/lib/statusValidation.ts`

Se necessário, também vou extrair utilitários novos para evitar que `DynamicFormBuilder` volte a concentrar responsabilidade demais.

---

## 10) Resultado esperado
- O `DynamicFormBuilder` fica responsável só pela montagem do formulário.
- As regras de cada campo permanecem independentes e centralizadas.
- Cada view pode definir sua própria estrutura de formulário sem alterar o motor do campo.
- Se o usuário não tiver permissão para ver um campo incluído naquela estrutura, o próprio campo não renderiza.
- A aba “Pagamentos” renderiza somente pagamentos.
- Card e modal de pagamento passam a refletir exatamente a mesma regra de metadata/permissão.
- A arquitetura fica extensível para futuras views sem acoplamento entre layout e regra de campo.
