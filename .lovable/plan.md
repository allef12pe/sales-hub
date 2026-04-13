

# Plano: Corrigir Permissões Padrão, AdminFuncoes CRUD, Scroll e Documentação

## Problemas Identificados

1. **Tabela errada para permissões padrão**: `usuarios_permissoes.usuario_id` tem `NOT NULL`. O `set_default_permissions` tenta inserir com `usuario_id = NULL`, o que falha. Permissões padrão de times/funções precisam de uma tabela separada.

2. **AdminFuncoes incompleto**: Falta CRUD (criar, editar, excluir funções) e listagem de usuários pertencentes a cada função. A view deveria ser espelhada na de AdminTimes.

3. **Modal sem scroll funcional**: O `ScrollArea` no `DefaultPermissoesModal` não tem altura fixa explícita, fazendo permissões ficarem escondidas.

4. **RPCs duplicadas**: Já existem RPCs que gerenciam permissões de usuários. As novas `set_user_permissions`/`get_user_custom_permissions` foram criadas sem necessidade -- o sistema existente já lida com isso via `PermissaoEditorView`.

5. **Faltam arquivos de contexto .md** para cada módulo.

## Execução

### 1. Migração SQL -- Nova tabela `permissoes_padrao`

Criar `analytics.permissoes_padrao` para armazenar padrões de times e funções separadamente:

```
analytics.permissoes_padrao:
  id bigint PK
  entidade_tipo text ('time' | 'role')
  entidade_id bigint (referência ao time_id ou role_id)
  permissao text
  escopo text ('proprio' | 'todos' | 'personalizado')
  created_at timestamptz
  UNIQUE (entidade_tipo, entidade_id, permissao)
```

Recriar RPCs `get_default_permissions_by_entity` e `set_default_permissions` para usar esta nova tabela.

Remover RPCs desnecessárias: `get_user_custom_permissions` e `set_user_permissions` (o sistema existente de `PermissaoEditorView` já cobre permissões de usuário).

Criar RPCs CRUD para roles: `upsert_role(p_id, p_nome)` e `delete_role(p_id)`.

### 2. AdminFuncoes -- Espelhar AdminTimes

Reescrever `AdminFuncoes.tsx` com:
- Botão "Nova Função" (criar)
- Tabela com colunas: Função, Usuários (badges), Ações (editar/permissões/excluir)
- Modal de edição (nome da função)
- Modal de confirmação para exclusão
- Botão Shield para permissões padrão
- Usa `get_usuarios_by_funcao` (já existe) para mostrar membros

### 3. Corrigir Scroll no DefaultPermissoesModal

Adicionar altura máxima fixa no `ScrollArea`: `className="flex-1 min-h-0 max-h-[60vh] pr-2"`.

### 4. Remover botão de permissões do AdminUsuarios

O botão Shield no AdminUsuarios abre o `DefaultPermissoesModal` com `entityType="usuario"`, mas isso é redundante com o sistema de `PermissaoEditorView` que já existe nas abas de Permissões. Remover o botão e o import do `DefaultPermissoesModal` de `AdminUsuarios.tsx`.

### 5. Criar arquivos de contexto .md

Criar em `.lovable/modules/`:
- `times.md` -- Gestão de times, membros, RPCs
- `funcoes.md` -- Gestão de funções/roles, RPCs
- `permissoes.md` -- Sistema de permissões granular, tabelas, RPCs, fluxo
- `funil.md` -- Status de leads e reuniões
- `leads.md` -- CRUD de leads, kanban, filtros
- `reunioes.md` -- CRUD de reuniões, kanban, agendamento
- `usuarios.md` -- Gestão de usuários, CRUD

## Arquivos Alterados

- **Migração SQL**: Criar tabela `permissoes_padrao`, recriar RPCs, criar `upsert_role`/`delete_role`
- `src/pages/AdminFuncoes.tsx` -- Reescrever com CRUD completo
- `src/components/configuracoes/DefaultPermissoesModal.tsx` -- Fix scroll, remover lógica de `usuario`
- `src/pages/AdminUsuarios.tsx` -- Remover botão Shield e import do modal
- `src/hooks/useAdminCrud.ts` -- Adicionar `upsertRole`, `deleteRole`
- `.lovable/modules/*.md` -- 7 arquivos de contexto

