

# Plano: Corrigir RPC `get_lead_id_by_number`

## Problema
A função `get_lead_id_by_number` existe no banco mas não tem permissões de execução para `authenticated`. As grants da migração original não foram aplicadas corretamente.

## Solução
Criar uma nova migração que:
1. Recria a função com `auth_check_autenticacao()` (padrão do projeto)
2. Reaplica REVOKE/GRANT corretamente

```sql
CREATE OR REPLACE FUNCTION public.get_lead_id_by_number(p_lead_number integer)
RETURNS TABLE(id integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM auth_check_autenticacao();
  RETURN QUERY
  SELECT l.id FROM analytics.leads_formulario l WHERE l."leadNumber" = p_lead_number LIMIT 1;
END;
$$;
REVOKE ALL ON FUNCTION public.get_lead_id_by_number(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lead_id_by_number(integer) TO authenticated, service_role;
```

## Arquivos
| Arquivo | Acao |
|---|---|
| Nova migração SQL | Recriar função com grants corretos |

Nenhuma mudança de código frontend necessária.

