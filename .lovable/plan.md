
Objetivo: fazer `/leads/:leadNumber` abrir o perfil do lead de forma confiável, buscando diretamente em `analytics.leads_formulario` e eliminando a ambiguidade atual nas RPCs.

Diagnóstico
- O problema principal não é mais só permissão.
- A tipagem gerada em `src/integrations/supabase/types.ts` mostra claramente ambiguidade em `get_lead_detail`: existem duas versões da função no banco (`int8` e `int4`), o que pode quebrar a chamada RPC.
- O fluxo atual ainda depende de 2 passos:
  1. `get_lead_id_by_number`
  2. `get_lead_detail`
- Mesmo que o lookup do ID funcione, a segunda chamada pode falhar ou retornar vazio por causa do overload legado.
- Além disso, há histórico no projeto de que overloads de RPC precisam ser removidos explicitamente para evitar esse tipo de erro.

Correção proposta
1. Simplificar a rota `/leads/:leadNumber`
- Remover a dependência do hook `useLeadIdByNumber` na página `src/pages/Leads.tsx`.
- Quando existir `leadNumber` na URL, renderizar o perfil passando o próprio número do lead, não o ID resolvido antes.

2. Ajustar o perfil para buscar direto por `leadNumber`
- Atualizar `LeadProfileView.tsx` para aceitar `leadNumber` como prop opcional, além de `leadId`.
- O perfil deve carregar os dados por uma única query, sem etapa intermediária de resolução de ID.

3. Criar uma RPC única para abrir lead por número
- Criar nova função, por exemplo `get_lead_detail_by_number(p_lead_number integer)`.
- Essa função deve:
  - consultar `analytics.leads_formulario` diretamente por `l."leadNumber" = p_lead_number`
  - retornar o mesmo payload de `get_lead_detail`, incluindo `etapa_id` e `etapa_nome`
  - manter `SECURITY DEFINER`
  - usar `auth_check_autenticacao()`
  - aplicar o mesmo filtro de `deletado IS NOT TRUE`

4. Eliminar a ambiguidade da RPC atual
- Criar migração para remover explicitamente as versões antigas de `get_lead_detail`.
- Recriar apenas uma versão oficial de `get_lead_detail`, com assinatura única e consistente.
- Isso evita novos erros PGRST de “Could not choose the best candidate function”.

5. Atualizar hooks
- Em vez de depender só de `useLeadDetail(leadId)`, adaptar o hook para suportar:
  - `leadId`, quando já existir
  - `leadNumber`, para a rota direta
- Alternativamente, criar `useLeadDetailByNumber(leadNumber)` se isso deixar o fluxo mais limpo.

6. Comportamento esperado após a correção
- Acessar `/leads/12345` deve:
  - consultar direto `analytics.leads_formulario`
  - carregar o lead correto
  - abrir o `LeadProfileView`
  - manter funcionando troca de etapa, status, tags e reuniões, porque o payload continuará trazendo o `id` interno do lead

Arquivos a alterar
- Nova migração SQL
  - criar `get_lead_detail_by_number`
  - remover overloads antigos de `get_lead_detail`
  - recriar a versão única de `get_lead_detail`
- `src/pages/Leads.tsx`
  - parar de resolver ID antes de abrir o perfil
- `src/hooks/useLeadDetail.ts`
  - suportar busca por `leadNumber` ou criar hook dedicado
- `src/components/leads/LeadProfileView.tsx`
  - aceitar abertura por `leadNumber` e continuar operando com o `id` retornado no detalhe

Detalhes técnicos
```text
Fluxo atual:
URL /leads/:leadNumber
-> get_lead_id_by_number
-> get_lead_detail
-> falha por overload/ambiguidade

Fluxo proposto:
URL /leads/:leadNumber
-> get_lead_detail_by_number
-> perfil abre direto
```

SQL esperado conceitualmente
```sql
DROP FUNCTION IF EXISTS public.get_lead_detail(bigint);
DROP FUNCTION IF EXISTS public.get_lead_detail(integer);

CREATE OR REPLACE FUNCTION public.get_lead_detail(...)
...

CREATE OR REPLACE FUNCTION public.get_lead_detail_by_number(p_lead_number integer)
RETURNS TABLE(...)
AS $$
BEGIN
  PERFORM auth_check_autenticacao();

  RETURN QUERY
  SELECT ...
  FROM analytics.leads_formulario l
  ...
  WHERE l."leadNumber" = p_lead_number
    AND l.deletado IS NOT TRUE
  LIMIT 1;
END;
$$;
```

Resultado esperado
- O lead passa a abrir corretamente pela URL.
- O frontend deixa de depender de uma RPC intermediária desnecessária.
- A ambiguidade de `get_lead_detail` é removida de vez.
- O comportamento fica alinhado ao que você pediu: consultar `leads_formulario`, obter o lead certo e então usar os demais dados normalmente.
