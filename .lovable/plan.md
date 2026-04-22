
## Corrigir o falso erro de `closer_id` sem afrouxar a persistência do comprovante

### Diagnóstico
O erro atual:
```text
Erro ao salvar: Nenhum registro foi atualizado para campo closer_id
```

aponta para uma validação nova da RPC `public.save_etapa_dados` que ficou rígida demais para campos top-level de `won`.

Hoje a função:
- percorre todos os campos do payload;
- faz `UPDATE` dinâmico por campo;
- e adiciona erro sempre que `ROW_COUNT = 0`.

O problema é que isso mistura dois cenários diferentes:
1. falha real de persistência;
2. campo que veio no payload, mas não deveria gerar erro fatal ao não atualizar linha naquele passo.

Pelo código atual, o erro está vindo deste trecho:
```sql
IF v_rows_affected = 0 THEN
  v_errors := v_errors || format('Nenhum registro foi atualizado para campo %s', v_key);
END IF;
```

Isso está em `supabase/migrations/20260422131827_f184ee2f-eb7c-457f-b9ac-8c6f2673c984.sql`.

### Causa mais provável
Para campos como `closer_id`, `sdr_id`, `produto_id`, `data_won` e `valor`, a RPC está tratando `ROW_COUNT = 0` como erro absoluto, mas esse critério não é confiável para este fluxo.

O que precisa continuar estrito é:
- se `link_comprovante` veio preenchido, ele precisa obrigatoriamente ser persistido;
- se isso não acontecer, a RPC deve falhar.

O que não deve continuar estrito do jeito atual é:
- transformar qualquer `ROW_COUNT = 0` de campos top-level em erro fatal genérico.

Em outras palavras:
- a proteção do comprovante está correta na intenção;
- a regra de erro foi expandida demais e passou a bloquear campos como `closer_id` sem provar que houve falha real do comprovante.

## O que será ajustado

### 1) Refinar a regra de erro na RPC
Atualizar `public.save_etapa_dados` para diferenciar:

#### Campos críticos de comprovante
Continuam com validação forte:
- se `link_comprovante` veio no payload;
- e não houve persistência real;
- a função deve falhar.

#### Campos top-level normais do `won`
Não devem mais gerar erro genérico apenas por `ROW_COUNT = 0`.

A regra será refinada para:
- registrar erro fatal só quando houver evidência real de falha de persistência relevante;
- não quebrar o save inteiro por causa da checagem genérica em `closer_id`.

### 2) Preservar a checagem específica de `link_comprovante`
Manter a lógica introduzida:
- `v_link_comprovante_received`
- `v_link_comprovante_persisted`

Mas deixar essa validação isolada do restante.

Objetivo:
```text
comprovante recebido e não persistido -> erro
closer_id sem update útil -> não mascarar como erro do comprovante
```

### 3) Revisar o bloco single-field da RPC
No trecho que salva campos simples:
- revisar o `where_clause` resolvido por `analytics._target_for_alias(...)`;
- garantir que o tratamento de `ROW_COUNT` não produza falso negativo para os campos do alias `w`.

Isso será feito sem alterar:
- `lock_edit`
- regras de etapa
- validação de obrigatórios antes do upload
- proteção contra falso sucesso do comprovante

### 4) Ajustar a mensagem de erro para ficar diagnóstica
Se houver falha real, a mensagem precisa dizer claramente:
- qual campo crítico falhou;
- se o problema foi no comprovante;
- e não usar `closer_id` como erro principal quando o foco da verificação é a persistência do pagamento.

## Arquivos envolvidos
- `supabase/migrations/...`
  - revisar `public.save_etapa_dados`
  - restringir a regra de erro fatal
  - manter a validação estrita de `link_comprovante`
- `src/hooks/useStatusFormulario.ts`
  - apenas se necessário para melhorar a mensagem exibida ao usuário
  - sem voltar a mostrar sucesso indevido

## Resultado esperado
```text
usuário clica salvar
-> campos obrigatórios são validados antes do upload
-> upload do comprovante retorna URL
-> payload inclui link_comprovante
-> RPC salva campos do won sem falso erro em closer_id
-> RPC exige persistência real do link_comprovante
-> sucesso só aparece quando o comprovante estiver efetivamente salvo
```

## O que não será alterado
- `lock_edit`
- permissões de edição por usuário específico
- regra de bloqueio por etapa
- validação obrigatória antes do upload
