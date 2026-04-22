
## Corrigir a persistência do comprovante sem mexer no `lock_edit`

### Diretriz confirmada
Não vou alterar o `lock_edit`.

Ele continua valendo exatamente como hoje:
- registros/bloqueios que dependem de edição por usuário específico permanecem protegidos;
- a correção do comprovante será feita sem liberar edição indevida de campos travados.

## Diagnóstico consolidado
O problema do comprovante pode estar em um destes pontos do fluxo:

```text
seleciona arquivo
-> arquivo fica em pendingUploads
-> clica Salvar
-> upload no Storage
-> URL retorna
-> URL é injetada em resolvedGroups[group][idx].valores.link_comprovante
-> monta payload
-> chama public.save_etapa_dados
-> update em analytics.wons_pagamento.link_comprovante
```

Hoje os pontos mais prováveis são:
1. a URL não estar entrando no payload final;
2. o payload estar saindo correto, mas a RPC não atualizar o registro esperado;
3. a validação/frontend interromper o fluxo depois do upload e antes da persistência;
4. o save parcial do grupo sobrescrever ou descartar `link_comprovante` em algum momento.

## O que será ajustado

### 1) Instrumentar a investigação do fluxo do comprovante
Vou rastrear explicitamente o caminho do `link_comprovante` sem alterar a regra de permissão:
- confirmar se o `upload()` retorna URL;
- confirmar se essa URL entra em `resolvedGroups[groupCode][idx].valores[fieldCode]`;
- confirmar se o `payload` enviado para `public.save_etapa_dados` contém `link_comprovante`;
- confirmar se a RPC recebe e aplica esse valor no `UPDATE` de `analytics.wons_pagamento`.

### 2) Corrigir a ordem do salvamento no frontend
O fluxo será reorganizado para respeitar esta regra:
- se ainda faltarem dados obrigatórios, não sobe arquivo e não tenta salvar;
- só depois que a etapa estiver apta a salvar é que o upload acontece;
- após o upload bem-sucedido, a URL entra no payload e a RPC é chamada na mesma tentativa.

Resultado:
```text
sem obrigatórios preenchidos -> não faz upload
com obrigatórios preenchidos -> faz upload -> recebe URL -> salva banco
```

Isso evita arquivo órfão no bucket e elimina o cenário “subiu no Storage mas nem tentou persistir”.

### 3) Preservar o `lock_edit` e tratar apenas o comprovante no fluxo principal
Como o `lock_edit` não pode ser alterado:
- não vou destravar edição de campos bloqueados;
- a investigação ficará centrada no fluxo do botão principal **Salvar**;
- o upload deferido continuará apenas anexando o arquivo em memória até esse save final.

Se houver campos obrigatórios bloqueados por regra da etapa, isso será tratado como regra de negócio preservada, não como algo a ser “afrouxado” no componente.

### 4) Verificar se o registro correto de pagamento está sendo atualizado
Vou conferir se o save usa corretamente:
- `groupCode`;
- `idx`;
- `reg.id`;
- `fieldCode = link_comprovante`.

O objetivo é garantir que a URL retornada do upload não fique só no estado local, e sim chegue ao registro certo de `analytics.wons_pagamento`.

### 5) Reforçar a persistência na RPC `public.save_etapa_dados`
Sem mudar a regra funcional de permissões, a revisão da RPC será focada em:
- confirmar que `link_comprovante` está mapeado para a coluna física correta;
- persistir `NULL` quando o valor vier vazio ou nulo;
- persistir a URL quando ela vier preenchida;
- melhorar a mensagem de erro para deixar explícito quando o campo foi recebido, mas não foi aplicado.

### 6) Validar a leitura após o save
Depois da correção:
- salvar comprovante;
- verificar no banco se `analytics.wons_pagamento.link_comprovante` foi atualizado;
- recarregar a tela;
- confirmar que o hook e a view leem o valor salvo corretamente.

## Arquivos e áreas da correção
- `src/components/shared/DynamicFormBuilder.tsx`
  - validar antes do upload;
  - garantir que a URL retornada entre no payload final;
  - impedir avanço se a etapa ainda não puder ser salva.
- `public.save_etapa_dados`
  - revisar persistência de `link_comprovante`;
  - garantir `NULL` quando vazio e URL quando preenchido;
  - melhorar rastreabilidade do erro.
- revisão pontual do consumo já alinhado de pagamentos
  - manter `link_comprovante` como nome único de ponta a ponta.

## O que não será alterado
- `lock_edit`
- regra de usuário específico poder editar determinados dados
- política de bloqueio por etapa

## Resultado esperado
```text
usuário anexa comprovante
-> arquivo fica pendente
-> clica Salvar
-> sistema valida se pode salvar a etapa
-> faz upload no Storage
-> recebe URL
-> inclui URL em link_comprovante no payload
-> public.save_etapa_dados atualiza analytics.wons_pagamento.link_comprovante
-> ao recarregar, o comprovante aparece salvo
```
