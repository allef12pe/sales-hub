
Objetivo: corrigir o fluxo de detalhe do lead para que `/leads/256172` resolva o `id = 56067` e então carregue o perfil com as RPCs protegidas.

O que verifiquei
- A tabela base está correta:
  - `analytics.leads_formulario`
  - `leadNumber = 256172`
  - `id = 56067`
- Então o mapeamento esperado existe no banco.
- As RPCs protegidas não podem ser validadas diretamente via leitura SQL anônima porque hoje elas chamam `auth_check_autenticacao()`.
- Mesmo assim, a análise do código e das migrations mostra que a função atual foi recriada com referências incorretas ao schema real.

Problema raiz
- A migration mais recente de detalhe do lead (`supabase/migrations/20260414164653_200173a1-4c95-433a-926a-4ffc4702438e.sql`) usa nomes/colunas errados dentro das RPCs:
  - usa `analytics.lead_tag`, mas a tabela real é `analytics.lead_tags`
  - usa `analytics.lead_interesse`, mas a real é `analytics.lead_interesses`
  - usa `analytics.lead_etapa`, mas a real é `analytics.lead_etapas`
  - usa `l."nutshellLeadId"` e `l."stepSubmitted"`, mas as colunas reais são `nutshell_lead_id` e `step_submitted`
- Resultado: o frontend chama a RPC, ela falha, e a tela acaba parecendo “lead não encontrado”.
- Além disso, `src/pages/Leads.tsx` não trata `error` de `useLeadIdByNumber()`, então erro de RPC vira falso “não encontrado”.

Plano de correção
1. Criar uma nova migration SQL para recriar:
   - `get_lead_id_by_number(bigint)`
   - `get_lead_detail(bigint)`
   - `get_lead_detail_by_number(bigint)`
2. Na nova versão, alinhar tudo com o schema real:
   - `analytics.lead_tags`
   - `analytics.lead_interesses`
   - `analytics.lead_etapas`
   - `analytics.lead_status`
   - `analytics.produto`
   - colunas `nutshell_lead_id` e `step_submitted`
3. Manter o fluxo correto do frontend:
   - `/leads/:leadNumber`
   - `get_lead_id_by_number(:leadNumber)` → `56067`
   - `LeadProfileView(56067)`
   - `get_lead_detail(56067)`
4. Ajustar a UI para diferenciar:
   - erro da RPC
   - lead realmente inexistente
   Isso evita mostrar “não encontrado” quando o problema for erro de função.
5. Testar o caso real:
   - `leadNumber = 256172`
   - validar que retorna `id = 56067`
   - validar que o detalhe carrega
   - validar que reuniões/tags/interesses não quebram mesmo quando vierem vazios

Detalhe técnico
```text
Fluxo esperado:
 /leads/256172
   -> get_lead_id_by_number(256172)
   -> id 56067
   -> get_lead_detail(56067)
   -> LeadProfileView renderiza normalmente
```

Arquivos envolvidos
- `supabase/migrations/...` — nova migration corrigindo as 3 RPCs
- `src/pages/Leads.tsx` — tratamento explícito de erro na resolução do id
- opcionalmente `src/hooks/useLeadDetail.ts` — só se precisarmos expor melhor os erros para a tela

Resultado esperado
- `get_lead_id_by_number(256172)` resolve `56067`
- `get_lead_detail(56067)` retorna os dados do lead
- a rota `/leads/256172` abre o perfil corretamente
