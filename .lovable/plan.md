
Objetivo: voltar o fluxo de detalhe do lead para o caminho simples e confiável que você descreveu: `/leads/:leadNumber` -> buscar o `id` pelo `leadNumber` -> usar o `id` nas RPCs já existentes.

Diagnóstico
- O problema não está na rota em si. `src/pages/Leads.tsx` já recebe `:leadNumber` corretamente.
- O fluxo atual foi desviado para `useLeadDetailByNumber()` em `src/components/leads/LeadProfileView.tsx`.
- Esse hook depende da RPC nova `get_lead_detail_by_number`, criada na migração `supabase/migrations/20260414160725_ab208c70-eacd-4cfc-a9b6-9523a26ff618.sql`.
- Nessa migração há forte indício de quebra: ela usa `analytics.lead_statuses` e `analytics.produtos`, enquanto o restante do projeto/migrações usa `analytics.lead_status` e `analytics.produto`.
- Ou seja: a tela de detalhe ficou dependendo de uma RPC nova e mais frágil, em vez de seguir o fluxo simples que já existia por `leadNumber -> id -> detalhe por id`.

Plano de correção
1. Simplificar a entrada da rota
- Em `src/pages/Leads.tsx`, manter `/leads/:leadNumber` apenas como ponto de entrada.
- Ao entrar nessa rota, resolver o `id` interno do lead usando a função existente `get_lead_id_by_number`.
- Só renderizar o perfil quando o `id` tiver sido encontrado.

2. Voltar o perfil para o fluxo por `id`
- Em `src/components/leads/LeadProfileView.tsx`, parar de usar `useLeadDetailByNumber`.
- O componente deve receber `leadId` e usar `useLeadDetail(leadId)`.
- Assim, reuniões, tags, status, etapa e demais ações continuam usando o mesmo `id` interno em todo o restante do fluxo.

3. Ajustar os hooks para o caminho correto
- Em `src/hooks/useLeadDetail.ts`, manter `useLeadDetail(leadId)` como hook principal do perfil.
- Se existir `useLeadDetailByNumber`, ele deixa de ser usado nessa tela.
- Se necessário, criar/reativar um hook simples `useLeadIdByNumber(leadNumber)` só para resolver o `id` da rota.

4. Corrigir a RPC nova quebrada no banco
- Criar uma migração para corrigir ou remover a dependência de `get_lead_detail_by_number`.
- Se a função for mantida, ela precisa usar os nomes reais das tabelas já adotados no projeto (`analytics.lead_status` e `analytics.produto`, não os nomes pluralizados).
- Se a função não for mais necessária para a tela, o perfil deixa de depender dela.

5. Ajustar invalidação de cache
- Mutations e tags hoje invalidam `["lead-detail", leadId]`.
- Como o detalhe voltará a ser carregado por `id`, isso fica consistente novamente.
- Se algum fluxo ainda usar `leadNumber`, revisar a invalidação para evitar tela stale após editar etapa/status/tags.

Arquivos a alterar
- `src/pages/Leads.tsx`
- `src/components/leads/LeadProfileView.tsx`
- `src/hooks/useLeadDetail.ts`
- possivelmente um hook de lookup por número (`useLeadIdByNumber`)
- nova migração em `supabase/migrations/`

Resultado esperado
- Clicar em um lead em `/leads` navega para `/leads/:leadNumber`
- A tela resolve o `id` interno pela função já existente
- O perfil carrega usando `get_lead_detail(p_lead_id)`
- As demais consultas continuam funcionando com o `id` do lead
- O comportamento fica exatamente no fluxo que você descreveu

Detalhe técnico
```text
Fluxo corrigido:
Lista /leads
-> navigate("/leads/:leadNumber")
-> get_lead_id_by_number(:leadNumber)
-> recebe id
-> LeadProfileView(leadId)
-> useLeadDetail(leadId)
-> demais hooks usam o mesmo id
```
