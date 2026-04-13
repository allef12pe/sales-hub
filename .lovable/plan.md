

# Plano: Corrigir RPCs e Scroll do Modal de Permissões

## Problema

1. **RPCs apontam para tabela errada**: `get_default_permissions_by_entity` e `set_default_permissions` ainda consultam `analytics.usuarios_permissoes` (onde `usuario_id NOT NULL` impede inserções com NULL). Precisam apontar para `analytics.permissoes_padrao`.

2. **ScrollArea sem altura fixa funcional**: Apesar de ter `max-h-[60vh]`, o `ScrollArea` do Radix precisa de uma altura explícita (`h-[60vh]`) para funcionar corretamente.

## Alterações

### 1. Migração SQL — Recriar RPCs

Reescrever ambas as funções para usar `analytics.permissoes_padrao`:

- **`get_default_permissions_by_entity`**: `SELECT permissao, escopo FROM analytics.permissoes_padrao WHERE entidade_tipo = p_entity_type AND entidade_id = p_entity_id`
- **`set_default_permissions`**: `DELETE FROM analytics.permissoes_padrao WHERE entidade_tipo = ... AND entidade_id = ...` seguido de `INSERT` do array de permissões

### 2. Frontend — Fix scroll

Em `DefaultPermissoesModal.tsx`, trocar o `ScrollArea` de `max-h-[60vh]` para `h-[60vh]` para garantir que o componente Radix calcule a área de rolagem corretamente.

## Arquivos

- **Migração SQL**: Recriar 2 RPCs
- `src/components/configuracoes/DefaultPermissoesModal.tsx`: Fix altura do ScrollArea

