
# Fix de performance na aba Analytics de Atendimento

## Diagnóstico
O problema principal está confirmado na RPC `get_atendimento_contato_by_sdr`:

- ela retorna `500` com `statement timeout` quando roda sem filtro de SDR
- com 1 ou 2 SDRs ela responde, então o gargalo é volume + SQL ineficiente
- hoje a função faz subqueries correlacionadas repetidas para cada lead:
  - `EXISTS (...)` em `analytics.bant`
  - `NOT EXISTS (...)` em `analytics.bant`
  - `SELECT min(logado_em)` em `analytics.bant`
- isso explode o custo quando a página consulta o período inteiro

Além disso, o frontend dispara as queries de Analytics junto com o restante da página, então a tela fica lenta mesmo antes de o usuário realmente focar na aba Analytics.

## O que vou implementar

### 1. Reescrever a função SQL pesada
Atualizar `get_atendimento_contato_by_sdr` para uma versão otimizada, usando CTEs e um único join com a primeira ocorrência de BANT por lead.

Estratégia:
- filtrar primeiro os leads do período + SDRs selecionados
- montar uma CTE com `first_bant` por `lead_id` usando `MIN(logado_em)`
- fazer `LEFT JOIN` dessa CTE nos leads filtrados
- calcular:
  - `contato` = `first_bant is not null`
  - `sem_contato` = `first_bant is null`
  - `avg_tempo_horas` = diferença entre `first_bant` e `created_at`
- eliminar os `EXISTS`/subselects repetidos

Isso deve remover os `500` por timeout.

### 2. Reduzir o volume retornado pelas tabelas de Analytics
Como você já pediu para tirar a coluna SDR das duas tabelas, vou aproveitar isso para deixar a resposta do banco mais enxuta:

- agregar no SQL por `date`
- manter o filtro opcional por SDR apenas no `WHERE`
- não retornar mais linhas por SDR quando a UI não precisa disso

Resultado:
- menos linhas trafegando
- menos trabalho no frontend
- carregamento mais rápido

### 3. Ajustar também a query de reuniões
A `get_atendimento_reunioes_by_sdr` não está quebrando, mas ainda traz muitas linhas por SDR/dia.

Vou alinhar a mesma lógica:
- filtrar por SDR no banco
- agregar por dia no SQL
- retornar só os campos necessários para a tabela geral

### 4. Evitar carregar Analytics antes da hora
Hoje `useAtendimentoDashboard` executa as queries da aba Analytics sempre que a página monta.

Vou ajustar o fluxo para:
- controlar a aba ativa em `src/pages/ComercialAtendimento.tsx`
- passar um `enableAnalytics` para o hook
- só rodar `reunioes` e `contato` quando a aba ativa for `"analytics"`

Arquivos envolvidos:
- `src/pages/ComercialAtendimento.tsx`
- `src/components/comercial/ComercialPageLayout.tsx`
- `src/hooks/useAtendimentoDashboard.ts`

### 5. Melhorar estado de erro no frontend
Se a query de Analytics falhar, a UI não deve só ficar “Carregando dados...”.

Vou ajustar para:
- expor `error` separado no hook
- mostrar mensagem clara na aba Analytics quando houver falha
- manter Métricas funcionando mesmo se uma query analítica falhar

## Arquivos que devem mudar

| Arquivo | Ação |
|---|---|
| Migration SQL | Reescrever `get_atendimento_contato_by_sdr` |
| Migration SQL | Otimizar `get_atendimento_reunioes_by_sdr` para retorno agregado |
| `src/hooks/useAtendimentoDashboard.ts` | Adicionar `enableAnalytics`, estados de erro e novos tipos agregados |
| `src/pages/ComercialAtendimento.tsx` | Controlar aba ativa e disparo condicional das queries |
| `src/components/comercial/ComercialPageLayout.tsx` | Permitir controlar a aba ativa externamente |
| `src/components/atendimento/AnalyticsAtendimento.tsx` | Ajustar para novo shape agregado + estado de erro |

## Detalhe técnico
A causa real do timeout não parece ser React nem renderização; é a função SQL atual. O padrão abaixo é o gargalo:

```sql
count(*) FILTER (WHERE EXISTS (... bant ...))
count(*) FILTER (WHERE NOT EXISTS (... bant ...))
SELECT min(logado_em) FROM analytics.bant ...
```

Isso é executado repetidamente para cada linha de `analytics.leads_formulario`.

A correção ideal é transformar isso em algo próximo de:

```sql
WITH leads_filtrados AS (...),
first_bant AS (
  SELECT lead_id, MIN(logado_em) AS first_logado_em
  FROM analytics.bant
  GROUP BY lead_id
)
SELECT ...
FROM leads_filtrados lf
LEFT JOIN first_bant fb ON fb.lead_id = lf.nutshell_lead_id
GROUP BY ...
```

Se necessário, complemento com índices de apoio nas colunas usadas no filtro/join:
- `analytics.leads_formulario(created_at, sdr_id, nutshell_lead_id)`
- `analytics.bant(lead_id, logado_em)`

## Resultado esperado
Depois dessa implementação:
- a aba deixa de gerar vários `500`
- o carregamento inicial da página fica mais leve
- a Analytics só consulta quando aberta
- as duas tabelas passam a usar dados gerais, coerentes com a UI atual
