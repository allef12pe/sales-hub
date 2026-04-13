

# Plano: Corrigir Camada de Autorização e Soft Delete

## Problema Identificado

A migração principal da camada de autorização **não foi aplicada corretamente**. Apenas 3 coisas foram criadas no banco:

1. `auth_check_autenticacao()` -- OK
2. `auth_get_usuario_id()` -- **QUEBRADA** (referencia `analytics.auth_user_map` que não existe)
3. `auth_check_permissao()` -- OK
4. `insert_reuniao_agendada` -- OK (mas falha porque depende do item 2)

**O que NÃO foi aplicado:**
- Nenhuma RPC recebeu auth checks (ex: `get_leads_kanban` continua sem verificação)
- `delete_sdr_reuniao` ainda faz `DELETE FROM analytics.reuniao` (hard delete)
- `delete_closer_won` ainda faz `DELETE FROM analytics.wons` (hard delete)
- `cancel_sdr_reuniao` não foi criada
- Nenhum filtro `WHERE deletado = false` foi adicionado nas RPCs de leitura
- Nenhum REVOKE/GRANT foi executado

## Plano de Execução

### Migração 1 -- Corrigir `auth_get_usuario_id` (fix imediato)

Recriar a função para usar `analytics.usuarios.auth_id` diretamente (coluna que já existe e é preenchida pelo `link_auth_user`), eliminando a dependência da tabela inexistente `auth_user_map`:

```sql
SELECT u.id INTO v_id
FROM analytics.usuarios u
WHERE u.auth_id = auth.uid()
LIMIT 1;
```

Isso resolve o erro imediato de agendamento de reunião.

### Migração 2 -- Auth checks em todas as RPCs + soft delete + REVOKE/GRANT

Uma migração consolidada que:

1. **Adiciona auth checks** (`auth_check_autenticacao`, `auth_get_usuario_id`, `auth_check_permissao`) em todas as RPCs conforme o mapeamento do plano original
2. **Converte deletes para soft delete**:
   - `delete_sdr_reuniao` → `cancel_sdr_reuniao` (UPDATE status para "Cancelada")
   - `delete_closer_won` → UPDATE `deletado = true`
   - Outros deletes com coluna `deletado` → UPDATE ao invés de DELETE
3. **Filtra registros deletados** nas RPCs de leitura (`WHERE deletado = false` ou `WHERE deletado IS NOT TRUE`)
4. **REVOKE anon / GRANT authenticated + service_role** em todas as RPCs protegidas

### Frontend

- Atualizar `useAdminCrud.ts` se referencia `delete_sdr_reuniao` → `cancel_sdr_reuniao`
- Nenhuma outra mudança de frontend necessária (usePermissoes já tem as flags granulares)

## Detalhes Técnicos

A migração 2 será grande (~40 RPCs) mas é uma única migração SQL. Cada RPC será recriada com `CREATE OR REPLACE` (ou `DROP + CREATE` quando a assinatura mudar) seguindo o padrão:

```sql
PERFORM auth_check_autenticacao();
v_uid := auth_get_usuario_id();
PERFORM auth_check_permissao('permissao.nome', v_uid);
-- lógica de negócio
```

RPCs que só precisam de autenticação (sem permissão específica) terão apenas `PERFORM auth_check_autenticacao()`.

