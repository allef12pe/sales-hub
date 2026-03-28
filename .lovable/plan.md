
# Ajuste de cálculo — Agendamento e Primeiro Contato (mesmo padrão de Fechamento)

## O que está acontecendo
Hoje, na RPC `get_atendimento_data`, os cálculos:
- `avg_lead_to_ra_hours` (Agendamento)
- `avg_lead_to_bant_hours` (Primeiro Contato)

ainda filtram por `lf.created_at` (data de criação do lead).  
Isso pode puxar registros fora da janela correta do evento e gerar distorções (inclusive valores negativos em cenários de dados inconsistentes).

## Plano de correção

### 1) Ajustar a RPC no banco (migration)
Vou criar uma migration para substituir `public.get_atendimento_data` e aplicar o mesmo padrão que você definiu:

- **Agendamento:** basear filtro em `ra.agendada_para`
- **Primeiro Contato:** basear filtro em `b.logado_em`
- Manter filtro por intervalo completo (`start_date` até `end_date 23:59:59`)
- Adicionar proteção para não calcular duração negativa (`evento >= lf.created_at`)

### 2) Fórmulas (seguindo seu padrão)
Aplicar divisão por `86400` (dias) nas duas médias:

```sql
AVG(EXTRACT(EPOCH FROM (ra.agendada_para - lf.created_at)) / 86400)
AVG(EXTRACT(EPOCH FROM (b.logado_em - lf.created_at)) / 86400)
```

com filtros:

```sql
ra.agendada_para >= start_date::timestamptz
AND ra.agendada_para <= (end_date||'T23:59:59')::timestamptz
```

```sql
b.logado_em >= start_date::timestamptz
AND b.logado_em <= (end_date||'T23:59:59')::timestamptz
```

e proteção adicional:

```sql
AND ra.agendada_para >= lf.created_at
AND b.logado_em >= lf.created_at
```

### 3) Ajustar frontend para unidade em dias
Como os dois campos passarão a retornar **dias**, vou alinhar a camada React para não interpretar esses valores como horas:

- `src/hooks/useAtendimentoDashboard.ts`  
  atualizar mapeamento/tipagem dos campos para dias (sem quebrar a leitura da RPC)
- `src/pages/ComercialAtendimento.tsx`  
  repassar os campos corretos para os cards
- `src/components/atendimento/TempoMedioAgendamentoCard.tsx`
- `src/components/atendimento/TempoPrimeiroContatoChart.tsx`  
  ajustar props/formatador para exibição coerente com dias (com fallback legível para períodos menores)

## Arquivos impactados
- `supabase/migrations/<nova_migration>.sql`
- `src/hooks/useAtendimentoDashboard.ts`
- `src/pages/ComercialAtendimento.tsx`
- `src/components/atendimento/TempoMedioAgendamentoCard.tsx`
- `src/components/atendimento/TempoPrimeiroContatoChart.tsx`

## Validação após aplicar
1. Rodar filtro de período em `/comercial/prevendas/gerencial/atendimento`.
2. Conferir que **Agendamento** e **Primeiro Contato** não aparecem negativos.
3. Validar números com SQL manual (mesmo intervalo) para garantir aderência.
4. Confirmar unidade visual coerente nos cards.
