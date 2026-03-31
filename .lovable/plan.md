

# Filtrar apenas SDRs ativos na RPC

## Mudança
Atualizar a função `get_usuarios_by_funcao` para adicionar `AND u.ativo = true` no WHERE.

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | `CREATE OR REPLACE` da RPC adicionando filtro `ativo = true` |

