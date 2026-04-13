

# Plano: Corrigir auth_check_permissao + Adicionar "Permitir ver reuniões"

## Problema

A função `auth_check_permissao` está quebrada porque faz JOIN incorreto:
- Tenta `JOIN analytics.permissoes p ON p.id = up.permissao_id` -- mas `permissoes` não tem coluna `id` e `usuarios_permissoes` não tem `permissao_id`
- Referencia `p.nome` -- mas a coluna é `p.permissao`
- Resultado: toda verificação de permissão falha, ninguém consegue ver reuniões

A tabela `usuarios_permissoes` já armazena a permissão como texto na coluna `permissao` (ex: `'reuniao.ver'`), então o JOIN é desnecessário.

## Execução

### 1. Migração SQL -- Corrigir `auth_check_permissao`

Recriar a função para consultar `usuarios_permissoes.permissao` diretamente:

```sql
-- Verificação por usuário
SELECT EXISTS(
  SELECT 1 FROM analytics.usuarios_permissoes up
  WHERE up.usuario_id = p_usuario_id
    AND up.permissao = p_permissao
) INTO v_has;

-- Verificação por role
SELECT EXISTS(
  SELECT 1 FROM analytics.usuarios_permissoes up
  WHERE up.role_id = v_role_id
    AND up.permissao = p_permissao
) INTO v_has;
```

### 2. Frontend -- Adicionar "Permitir ver reuniões" na página de permissões

Adicionar um novo `PermissaoSection` em `ConfiguracoesPermissoesReunioes.tsx`:

```
title: "Permitir ver reuniões"
permissao: "reuniao.ver"
descricao: "Define quem pode visualizar a lista de reuniões."
```

## Impacto

- Corrige a visualização de reuniões (e todas as outras RPCs protegidas por permissão)
- Permite configurar quem pode ver reuniões na UI de permissões

