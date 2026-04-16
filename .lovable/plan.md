

# Correção: Formulário Dinâmico Cross-Entidade

## Problemas identificados

### 1. `auth_check_autenticacao()` não encontrada
As RPCs `get_etapa_dados`, `save_etapa_dados`, `upsert_status_formulario` e `get_status_formulario` usam `SET search_path TO 'analytics'`, mas `auth_check_autenticacao()` está no schema `public`. Todas as chamadas falham com `function auth_check_autenticacao() does not exist`.

**Correção**: Qualificar a chamada como `public.auth_check_autenticacao()` em todas as RPCs.

### 2. RPCs sem resolução cross-entidade
As RPCs atuais só buscam dados da tabela principal (ex: `wons_novo` para `won`). Os atributos de `lead_perfil`, `cliente` e `pagamento` nunca são resolvidos — o plano aprovado incluía essa lógica mas ela não foi implementada nas RPCs deployadas.

**Correção**: Reescrever `get_etapa_dados` e `save_etapa_dados` com:
- Resolução do `lead_id` a partir da entidade principal
- JOINs dinâmicos para cada `entidade_tipo` do atributo
- Para `save_etapa_dados`: escrita na tabela correta baseada no `entidade_tipo` do atributo

### 3. `get_status_formulario` não retorna `entidade_origem`
O frontend precisa do campo `entidade_origem` para agrupar campos, mas a RPC não o inclui.

**Correção**: Adicionar `ea.entidade_tipo AS entidade_origem` ao retorno.

### 4. Modal de edição: lista de campos transborda os botões
O `ScrollArea` do modal não está contido dentro do espaço disponível — ultrapassa os botões "Salvar" e "Cancelar".

**Correção**: Ajustar o layout do `DialogContent` para usar `flex flex-col` com `overflow-hidden` e garantir que o `ScrollArea` respeite o espaço entre header e footer.

## Implementação

### Migração SQL (1 arquivo)
Recriar as 4 RPCs com:
- `public.auth_check_autenticacao()` (qualificada com schema)
- `get_etapa_dados`: loop por campos, para cada atributo verifica `entidade_tipo` e faz query na tabela correta
- `save_etapa_dados`: para cada chave, identifica a tabela destino e atualiza lá
- `get_status_formulario`: retorna `entidade_origem`
- `upsert_status_formulario`: corrige referência ao auth

### Frontend (1 arquivo)
**`src/pages/AdminFunil.tsx`** — Ajustar o layout do `StatusEditModal`:
- `DialogContent`: `flex flex-col overflow-hidden`
- Container dos campos: `flex-1 min-h-0 overflow-hidden`
- `ScrollArea`: altura limitada com `h-full` em vez de `max-h-[40vh]`

## Arquivos alterados

| Arquivo | Ação |
|---------|------|
| `supabase/migrations/xxx.sql` | DROP + CREATE das 4 RPCs corrigidas |
| `src/pages/AdminFunil.tsx` | Fix layout overflow do modal |

