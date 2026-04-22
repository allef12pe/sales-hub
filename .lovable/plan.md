
## Ajustes em vendas, pagamentos e permissões

### 1) Alinhar o modal de pagamento ao mesmo motor de metadados/permissões
Hoje o pagamento já nasce da estrutura `multi_group` do formulário dinâmico, mas o modal (`EntityRecordModal`) ainda resolve regras de forma parcial e diferente do renderer principal.

**Vou ajustar para:**
- fazer o modal usar exatamente a mesma base de decisão de renderização já usada no `FieldRenderer` + `resolveFieldRules`;
- passar o contexto real de permissões do usuário para o modal de registro (`isAdmin`, `hasPermission`);
- respeitar no modal:
  - `permissao_ver`
  - `permissao_editar`
  - `visivel`
  - `editavel`
  - `render_config.display_mode`
- garantir o comportamento correto:
  - pode ver e não pode editar → read-only
  - pode editar → edição inline ou modo de formulário conforme o metadata
  - campo obrigatório sem permissão de ver/editar → aparece como exceção read-only com aviso de pendência

**Problema identificado**
No estado atual:
- `FieldRenderer` consulta `usePermissoes`, mas
- `EntityRecordModal` e partes da validação montam regras sem passar esse mesmo contexto;
- além disso, o modal força `display_mode: "form"`, o que pode divergir do metadata configurado.

**Resultado esperado**
O mesmo campo de pagamento terá o mesmo comportamento:
- no card/lista,
- na tela da venda,
- no modal de pagamento,
- e na validação de obrigatórios.

### 2) Sincronizar renderização com permissões em todos os pontos de vendas
Vou consolidar a regra para que a renderização não dependa do componente onde o campo aparece.

**Arquivos centrais**
- `src/components/shared/EntityRecordModal.tsx`
- `src/components/shared/EntityListRenderer.tsx`
- `src/components/shared/DynamicFormBuilder.tsx`
- `src/components/shared/FieldRenderer.tsx`
- `src/components/shared/fieldRuleUtils.ts`
- `src/lib/statusValidation.ts`

**Ajustes**
- eliminar diferenças entre modal, lista e builder principal;
- usar a mesma resolução para:
  - renderizar ou não renderizar;
  - read-only;
  - inline edit;
  - destaque de faltante;
  - exceção para obrigatório sem permissão;
- revisar a validação para `multi_group` de pagamento, para que “faltante” siga a mesma lógica da UI.

### 3) Trocar a seção manual de pagamentos da venda por renderização baseada no form builder
Hoje `VendaProfileView` tem uma listagem manual dos pagamentos, com badges/links/botão de excluir fora do motor de metadata.

**Vou substituir ou encapsular essa parte para que pagamentos sejam exibidos pelo fluxo metadata-driven**, aproveitando:
- `EntityListRenderer`
- `EntityRecordModal`
- metadados do grupo `pagamento`
- ações e campos definidos em `lista_config` / `render_config`

**Objetivo**
Evitar o cenário atual em que:
- na tela principal o usuário consegue anexar comprovante de um jeito,
- mas no modal o campo fica read-only por outra regra.

**Resultado**
Pagamento passa a ter uma única fonte de verdade de renderização.

### 4) Criar permissões operacionais de vendas e pagamentos
Vou adicionar suporte completo às novas permissões pedidas:

**Vendas**
- `venda.criar`
- `venda.editar`
- `venda.deletar`

**Pagamentos**
- `pagamento.validar`
- `pagamento.deletar`

**Significado**
- `venda.criar`: criar nova venda
- `venda.editar`: editar dados editáveis da venda
- `venda.deletar`: cancelar/excluir venda
- `pagamento.validar`: marcar `pago`, `validado` e preencher `validado_motivo`
- `pagamento.deletar`: excluir/cancelar pagamento
- edição de pagamento existente continua proibida como regra de negócio, exceto campos de validação se essa for a ação autorizada

### 5) Expor essas permissões na tela de configurações
Hoje existem páginas separadas para Leads, Reuniões e Administração, mas não para Vendas.

**Vou adicionar uma nova subview de permissões de vendas**
com itens para editar:
- criar venda
- editar venda
- deletar venda
- validar pagamento
- deletar pagamento

**Arquivos envolvidos**
- `src/App.tsx`
- `src/components/AppSidebar.tsx`
- `src/pages/ConfiguracoesPermissoes.tsx`
- novo `src/pages/ConfiguracoesPermissoesVendas.tsx`
- componentes já existentes:
  - `PermissaoSection`
  - `PermissaoEditorView`

### 6) Aplicar as permissões na UI de vendas
Depois de criar os códigos de permissão, vou conectá-los ao frontend.

**Na prática**
- botão/fluxo de nova venda condicionado por `venda.criar`
- ações de edição da venda condicionadas por `venda.editar`
- cancelar venda condicionado por `venda.deletar`
- exclusão de pagamento condicionada por `pagamento.deletar`
- ações de validação de pagamento condicionadas por `pagamento.validar`

**Também vou expandir o hook `usePermissoes()`**
com atalhos como:
- `canCreateVendas`
- `canEditVendas`
- `canDeleteVendas`
- `canValidatePagamentos`
- `canDeletePagamentos`

### 7) Garantir bloqueio também no backend
Como essas ações são operacionais e sensíveis, não basta esconder botão no frontend.

**Será necessário ajustar RPCs/funções do banco** para validar permissões nas operações:
- criação de venda
- atualização de campos de venda
- cancelamento de venda
- exclusão de pagamento
- validação de pagamento

**Importante**
Essa parte exige mudança no banco:
- revisar catálogo de permissões existente
- inserir novos códigos em `analytics.permissoes` se necessário
- reforçar verificação dentro das RPCs relevantes

Como estou em modo somente leitura, isso entra no plano de implementação após aprovação.

### 8) Remover a edição inline do valor da venda na view
Mesmo com a soma dos pagamentos já sendo a fonte de verdade, vou revisar a `VendaProfileView` para garantir que:
- o valor total nunca abra modal de edição;
- não exista lápis, ação de editar ou fallback de edição para esse campo;
- qualquer campo/metadata residual relacionado a valor dentro da view seja removido.

### 9) Testes e validação
Vou validar estes cenários:
- usuário com permissão de editar comprovante vê o campo editável no modal e na tela;
- usuário com apenas visualização vê read-only nos dois lugares;
- usuário sem permissão vê a exceção correta quando o campo é obrigatório e está faltando;
- usuário sem `pagamento.deletar` não consegue excluir;
- usuário sem `pagamento.validar` não consegue marcar pago/validado nem preencher motivo;
- usuário sem `venda.editar` não vê ações de edição da venda;
- valor da venda não é editável na view;
- renderização de pagamento fica consistente entre lista, modal e salvamento.

## Detalhes técnicos
- O desalinhamento principal hoje está em `EntityRecordModal`, que calcula regras sem o mesmo `permissionContext` usado pelo `FieldRenderer`.
- A seção “Pagamentos” em `VendaProfileView` está manual e paralela ao sistema metadata-driven, o que cria incoerência com o modal.
- A rota de permissões hoje só cobre Leads, Reuniões e Administração; Vendas precisa entrar nesse mesmo padrão.
- As permissões novas precisam existir em toda a cadeia:
  - catálogo/configuração
  - editor de permissões
  - hook frontend
  - bloqueio visual
  - bloqueio no backend

## Resultado esperado
- O modal de pagamento passa a refletir fielmente o metadata e as permissões do usuário.
- A tela da venda e o modal deixam de divergir.
- Vendas e pagamentos ganham permissões granulares editáveis em Configurações.
- O valor da venda fica somente derivado dos pagamentos, sem edição inline na view.
