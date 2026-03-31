

# Fix: Remover Overload Duplicado da RPC `get_atendimento_data`

## Problema
Existem duas versões da função `get_atendimento_data` no banco: uma com 2 parâmetros (antiga) e outra com 3 (nova, com filtro de SDR). Quando o frontend chama sem `p_sdr_nutshell_id`, o PostgreSQL não consegue resolver qual função usar e retorna erro, resultando em todos os valores zerados.

## Solução
Criar uma migration que dropa a versão antiga (2 parâmetros):

```sql
DROP FUNCTION IF EXISTS public.get_atendimento_data(text, text);
```

Isso deixa apenas a versão com 3 parâmetros (onde `p_sdr_nutshell_id` tem DEFAULT NULL), que funciona tanto com quanto sem filtro de SDR.

## Arquivos

| Arquivo | Acao |
|---------|------|
| Migration SQL | `DROP FUNCTION` da versao antiga com 2 params |

