
## Ajustar a arquitetura para que os cards também sejam montados pela camada de layout

### Objetivo arquitetural
Manter o desacoplamento que você definiu:

1. **DynamicFormBuilder = montagem**
   - decide quais blocos entram;
   - qual estilo visual cada bloco usa;
   - como cards/seções/listas são compostos;
   - quais campos entram no resumo visual do card.

2. **Motor de regras do campo = comportamento**
   - decide se o campo pode aparecer;
   - se pode editar;
   - se fica read-only;
   - se deve aparecer como pendência restrita;
   - se upload/link/select/inline edit é permitido.

O card não deve ter regra própria “hardcoded” de pagamento. Ele também precisa nascer de uma configuração declarativa de montagem.

---

## 1) Tirar do `EntityListRenderer` a responsabilidade de “inventar” o card
Hoje o `EntityListRenderer` ainda monta o card com lógica própria baseada em:
- `campos_resumo`
- `badges`
- `acoes`
- tratamento específico de upload

Isso reintroduz acoplamento no renderer.

### Ajuste
Vou transformar a composição visual do card em uma configuração explícita de layout, algo nesse espírito:

```text
pagamento: {
  style: {
    mode: "card_collection",
    variant: "inline"
  },
  card: {
    summary: [
      { campo: "nome" },
      { campo: "valor", prefix: "Valor: " },
      { campo: "status" }
    ],
    badges: [...],
    actions: [...]
  }
}
```

### Resultado esperado
O renderer deixa de decidir sozinho “como é um card de pagamento”.
Ele apenas recebe uma estrutura declarativa e renderiza.

---

## 2) Separar “layout do grupo” de “regra do campo”
Vou introduzir uma distinção clara entre:

### Layout do grupo
Define:
- se o grupo usa `form_repeater` ou `card_collection`;
- se o card é inline, compacto, detalhado etc.;
- quais campos entram no resumo;
- ordem visual dos blocos;
- badges e ações visuais desejadas.

### Regra do campo
Continua definindo:
- `shouldRender`
- `canSee`
- `canEdit`
- `required`
- `showRestrictedMissing`

### Regra principal
Se o layout pedir um campo no card, isso **não garante renderização**.
Antes de aparecer:
- o campo passa pelo motor de regras;
- se o usuário não pode ver, ele não entra no card;
- se pode ver mas não editar, aparece read-only;
- se a ação depende de um campo não editável, ela some.

---

## 3) Fazer os cards usarem o mesmo modelo declarativo do builder
Em vez de o `DynamicFormBuilder` apenas delegar um grupo para `EntityListRenderer`, vou fazer a montagem passar por uma camada comum de composição.

### Essa camada vai resolver por grupo:
- tipo de bloco (`single`, `multi_group`);
- estilo visual (`inline`, `card`, `section`);
- quais campos entram no resumo do card;
- quais campos são exibidos dentro do modal;
- quais ações visuais o card pode tentar mostrar.

### Consequência prática
A view poderá declarar algo como:

```text
layout = {
  includeMultiGroups: true,
  groupCodes: ["pagamento"],
  groups: {
    pagamento: {
      mode: "card_collection",
      card: {
        summary: [
          { campo: "tipo_pagamento" },
          { campo: "valor" },
          { campo: "data_pagamento" }
        ],
        actions: [
          { tipo: "upload", campo: "link_comprovante" },
          { tipo: "delete" }
        ]
      }
    }
  }
}
```

E o renderer só executa essa montagem.

---

## 4) Parar de tratar “upload no card” como exceção isolada
Hoje a divergência existe porque o card usa uma decisão local para mostrar “Anexar”, enquanto o modal usa outra.

### Ajuste
A ação do card será derivada da composição declarativa + motor central de regras.

### Fluxo proposto
Para uma ação do card como:
```text
{ tipo: "upload", campo: "link_comprovante" }
```

o sistema vai resolver:
1. o layout pediu essa ação;
2. o campo existe no grupo;
3. o campo pode ser visto?
4. o campo pode ser editado nesse registro?
5. o registro está bloqueado por regra geral?
6. existe exceção permitida pelo metadata?

### Resultado esperado
O card não mostra mais “Anexar” por conta própria.
Ele só mostra se a mesma regra também permitir o campo no modal.

---

## 5) Fazer o modal ser apenas o detalhe do mesmo layout
O modal não deve redefinir o comportamento do registro.
Ele deve ser a continuação do mesmo modelo montado para o grupo.

### Ajuste
Vou alinhar assim:
- o layout define quais campos do grupo existem na experiência;
- o modal renderiza os campos do grupo usando `FieldRenderer`;
- o motor de regras decide visibilidade e edição;
- o card e o modal consultam a mesma resolução de ações/campos.

### Resultado esperado
Se o comprovante faz parte da composição do grupo e pode ser editado, aparece no card e no modal.
Se não pode, some dos dois ou fica somente leitura nos dois.

---

## 6) Corrigir a seção “Pagamentos” vazia sem quebrar o desacoplamento
A aba geral deve continuar apenas dizendo:
- quero montar o grupo `pagamento`;
- no estilo de card.

### Ajuste
Vou revisar a origem dos dados do grupo `pagamento` para que a view passe ao builder um payload que realmente contenha esse grupo, mantendo o builder neutro.

### Regra
A correção será na resolução da fonte de dados da view, não no motor de regras do builder.

### Resultado esperado
A aba “Informações gerais” volta a mostrar os cards de pagamento, mas agora obedecendo a composição declarativa do grupo.

---

## 7) Evolução da tipagem/configuração
Vou expandir a tipagem atual para suportar composição declarativa de grupo/card.

### Estrutura técnica proposta
- `dynamicFormLayout.ts`
  - continua resolvendo seções e grupos
  - passa a aceitar configuração visual por grupo

- `useStatusFormulario.ts`
  - pode ganhar tipos mais ricos para configuração de card/grupo

- `EntityListRenderer.tsx`
  - deixa de decidir estrutura
  - passa a receber um “resolved group layout”

- `EntityRecordModal.tsx`
  - usa os mesmos campos/configuração do grupo
  - sem reimplementar regra de ação

- `fieldRuleUtils.ts`
  - continua sendo a fonte única de comportamento
  - sem responsabilidade de montagem

---

## 8) Arquivos principais a ajustar
- `src/components/shared/dynamicFormLayout.ts`
- `src/components/shared/DynamicFormBuilder.tsx`
- `src/components/shared/EntityListRenderer.tsx`
- `src/components/shared/EntityRecordModal.tsx`
- `src/components/shared/fieldRuleUtils.ts`
- `src/components/shared/dynamicFormBuilderUtils.ts`
- `src/hooks/useStatusFormulario.ts`
- `src/components/vendas/VendaProfileView.tsx`

---

## Resultado esperado
- O card deixa de ser um renderer acoplado com regra própria.
- A montagem do card passa a ser declarativa, assim como o restante do formulário.
- A view poderá definir algo como “pagamentos em card inline com campos X, Y, Z”.
- O motor de regras continua separado e decide sozinho se cada campo/ação pode aparecer.
- Card e modal passam a refletir exatamente a mesma regra de metadata/permissão.
- A aba “Informações gerais” volta a exibir pagamentos corretamente, sem renderizar o formulário inteiro.
