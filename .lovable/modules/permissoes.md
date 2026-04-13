# Módulo: Permissões

## Tabelas
- `analytics.permissoes` — catálogo de ações (id, codigo, descricao)
- `analytics.usuarios_permissoes` — permissões granulares por usuário (usuario_id NOT NULL, permissao, escopo, relacao_tipo, role_id, time_id, segmento_id)
- `analytics.permissoes_padrao` — permissões padrão de times/funções (entidade_tipo, entidade_id, permissao, escopo)

## Fluxo de resolução
1. Verificar se o usuário tem permissão direta em `usuarios_permissoes`
2. Se `relacao_tipo = 'padrao_funcao'`, buscar em `permissoes_padrao` com `entidade_tipo='role'`
3. Se `relacao_tipo = 'padrao_time'`, buscar em `permissoes_padrao` com `entidade_tipo='time'`

## RPCs — Permissões de Usuário
- `get_user_permissions(p_usuario_id)` → retorna permissões resolvidas
- `get_permissoes_by_type(p_permissao)` → lista quem tem uma permissão específica
- `upsert_usuario_permissao(...)` → insere/atualiza permissão individual
- `delete_usuario_permissao(p_id)` → remove permissão individual

## RPCs — Permissões Padrão
- `get_default_permissions_by_entity(p_entity_type, p_entity_id)` → busca padrões de time/role
- `set_default_permissions(p_entity_type, p_entity_id, p_permissions)` → salva padrões (delete+insert)

## Hooks
- `usePermissoes()` — consome `get_user_permissions` para o usuário logado
- `usePermissoesByType(permissao)` — lista quem tem uma permissão

## UI
- `src/components/configuracoes/DefaultPermissoesModal.tsx` — modal para definir permissões padrão de time/role
- `src/components/configuracoes/PermissaoEditorView.tsx` — editor inline de permissões de usuário
- `src/pages/ConfiguracoesPermissoes.tsx` — página de permissões operacionais
- `src/pages/ConfiguracoesPermissoesLeads.tsx` / `ConfiguracoesPermissoesReunioes.tsx` — subviews

## Escopos disponíveis
- `proprio` — apenas dados do próprio usuário
- `todos` — todos os dados
- `personalizado` — regras granulares (segmento, time, etc.)
- `padrao_funcao` — herda da função (somente em usuarios_permissoes)
- `padrao_time` — herda do time (somente em usuarios_permissoes)
