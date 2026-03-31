

# Analytics Atendimento: Dados Reais + Granularidade

## Resumo
Remover a tabela "Reunião por Closer", conectar as duas tabelas restantes (Reuniões por SDR e Contato por SDR) a dados reais via novas RPCs, e adicionar toggle de granularidade (Dia/Semana/Mês).

## Novas RPCs

### 1. `get_atendimento_reunioes_by_sdr`
Retorna dados por SDR por data para a tabela "Reuniões por SDR":
```sql
-- Para cada SDR, por data: RA, RR, Wons
SELECT
  (ra.agendada_para AT TIME ZONE 'America/Sao_Paulo')::date AS date,
  ra.sdr_id,
  u.nome AS sdr_nome,
  count(DISTINCT ra.id) AS ra_count,
  count(DISTINCT r.id) AS rr_count,
  count(DISTINCT w.id) AS won_count
FROM analytics.reuniao_agendada ra
JOIN analytics.usuarios_provisorio u ON ra.sdr_id = u.nutshell_id
LEFT JOIN analytics.reuniao r ON r.lead_id = ra.lead_id
LEFT JOIN analytics.wons w ON w.lead_id::bigint = ra.lead_id
WHERE ra.agendada_para BETWEEN start..end
  AND (p_sdr_nutshell_ids IS NULL OR ra.sdr_id = ANY(p_sdr_nutshell_ids))
GROUP BY date, ra.sdr_id, u.nome
ORDER BY date, u.nome
```

### 2. `get_atendimento_contato_by_sdr`
Retorna dados por SDR por data para a tabela "Contato por SDR":
```sql
-- leads_total por SDR (do leads_formulario), bant_total por SDR, tempo médio lead→bant
SELECT
  (lf.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS date,
  lf.sdr_id,
  u.nome AS sdr_nome,
  count(*) AS leads_total,
  count(*) FILTER (WHERE EXISTS bant for lead) AS contato,
  -- sem_contato = leads_total - contato
  avg(tempo lead→bant) AS avg_tempo_agendamento
FROM analytics.leads_formulario lf
JOIN analytics.usuarios_provisorio u ON lf.sdr_id = u.nutshell_id
WHERE lf.created_at BETWEEN start..end
  AND (p_sdr_nutshell_ids IS NULL OR lf.sdr_id = ANY(p_sdr_nutshell_ids))
GROUP BY date, lf.sdr_id, u.nome
```

## Alterações Frontend

### `src/hooks/useAtendimentoDashboard.ts`
- Adicionar 2 novas queries com interfaces: `AtendimentoReunioesBySdr` e `AtendimentoContatoBySdr`
- Exportar hook ou queries adicionais que recebem dateRange e sdrNutshellIds

### `src/components/atendimento/AnalyticsAtendimento.tsx`
- Receber dados reais como props (mesmo padrão do `AnalyticsLeads`)
- Remover todo mock data e a seção "Reunião por Closer"
- Adicionar `GranularityToggle` (Dia/Semana/Mês) em cada tabela
- Agregar dados client-side por granularidade usando `bucketKey`/`bucketOrder` (mesmo padrão de AnalyticsLeads)

### `src/pages/ComercialAtendimento.tsx`
- Chamar as novas queries do hook
- Passar dados para `AnalyticsAtendimento` como props

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | 2 novas RPCs |
| `src/hooks/useAtendimentoDashboard.ts` | 2 novas queries + tipos |
| `src/components/atendimento/AnalyticsAtendimento.tsx` | Reescrever com dados reais + granularidade |
| `src/pages/ComercialAtendimento.tsx` | Passar dados ao componente |

