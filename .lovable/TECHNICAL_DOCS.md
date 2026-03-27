# Documentação Técnica — Módulo Pré-Vendas Gerencial

## 1. Arquitetura de Páginas

O módulo Pré-Vendas Gerencial está dividido em **3 páginas**, cada uma servida por uma rota dedicada:

| Página | Rota | Arquivo |
|--------|------|---------|
| Métricas de Leads | `/comercial/prevendas/gerencial/leads` | `src/pages/ComercialLeads.tsx` |
| Métricas de Atendimento | `/comercial/prevendas/gerencial/atendimento` | `src/pages/ComercialAtendimento.tsx` |
| Métricas de Custos | `/comercial/prevendas/gerencial/custos` | `src/pages/ComercialCustos.tsx` |

Cada página usa o layout compartilhado `ComercialPageLayout`, que renderiza **3 abas**:
- **Métricas** — Dashboard com cards e gráficos
- **Analytics** — Tabelas detalhadas com dados tabulares (accordions)
- **Comparação** — Seleção dinâmica de métricas para comparação A vs B

---

## 2. Estrutura de Dados Atual

### ⚠️ IMPORTANTE: Todos os dados são MOCK (hardcoded)

Nenhum componente do módulo Pré-Vendas Gerencial está conectado ao Supabase. Todos os dados são constantes definidas inline nos componentes.

### 2.1. Padrões de Dados por Tipo de Componente

#### KPI Cards (valores únicos)
Recebem props com valores string/number diretamente. Não possuem entidade.

```ts
// Exemplo: KpiCard
interface KpiCardProps {
  title: string;        // "Leads no Período"
  value: string;        // "12.482"
  subtitle?: string;    // "vs. 10.230 anterior"
  change?: string;      // "+22%"
  changeType?: "positive" | "negative";
  borderColor?: string; // "border-t-primary"
}
```

**Componentes que seguem este padrão:**
- `KpiCard` (Leads): 5 KPIs — Leads no Período, Taxa de Sucesso, Taxa SQL, Receita Média, Taxa de Descarte
- `ReunioesAgendadasCard` (Atendimento): Reuniões Agendadas (valor fixo: 142)
- `TaxaRaCard` (Atendimento): Taxa RA (valor fixo)
- `TaxaContatoCard` (Atendimento): Taxa de Contato (valor fixo: 68%)
- `TaxaNoShowCard` (Atendimento): Taxa No-Show
- `TaxaRrCard` (Atendimento): Taxa RR (valor fixo: 72%)
- `RoasCard` (Custos): ROAS
- `FaturamentoCard` (Custos): Faturamento
- `TicketMedioCard` (Custos): Ticket Médio

#### Gráficos de Barras/Área (séries temporais)
Usam arrays de objetos `{ label: string, value: number }` ou similar.

```ts
// Exemplo: SeasonalityHeatmap, VolumeChart
type DataPoint = { label: string; value: number };
```

**Componentes:**
- `VolumeChart`: dados por granularidade (Dia/Semana/Mês), filtro por status (MQL1, MQL2, MQL3, Qualificado, Desqualificado)
- `SeasonalityHeatmap`: toggle Horário/Período + granularidade (Dia/Semana/Mês)
- `TaxasConversaoChart`: dados diários (SEG-DOM), toggle entre RA/NO-SHOW/RR
- `TaxaBantsChart`: toggle QUALIFICADOS/DESQUALIFICADOS/REPESCAGEM
- `EfetividadeContatoChart`
- `TempoPrimeiroContatoChart`: recebe `activeTab` (new_lead | criacao)
- `TempoMedioAgendamentoCard`: recebe `activeTab` (new_lead | criacao)
- `TempoMedioFechamentoCard`: recebe `activeTab` (new_lead | criacao)

#### Gráficos Especiais
- `FunnelChart`: array estático `FUNNEL_STAGES` com 6 estágios (LEADS → MQL → SQL → RA → RR → WON), layout horizontal (desktop) / vertical funil (mobile)
- `ClassificationMatrix`: 3 classificações MQL1/MQL2/MQL3 com barras de progresso
- `RevenueDonut`: PieChart com 3 faixas de faturamento
- `TopCampaigns`: 4 campanhas com barras de progresso

#### Gráficos de Custos
- `CustoCampanhaChart`: BarChart por campanha
- `CustoLeadsQualChart`: BarChart custo por lead qualificado
- `CustoRaRrWonChart`: BarChart custo RA/RR/WON
- `LeadsCampanhaChart`: BarChart leads por campanha

#### Tabelas Analytics (dados tabulares)
Usam arrays de objetos tipados inline (sem interface separada).

**AnalyticsLeads** — 4 seções accordion:
1. Leads por Período: `{ periodo, mql1, mql2, mql3, classificados, desclassificados, taxa }`
2. Leads por Campanha: `{ campanha, qtdLeads, classificados, desclassificados, taxa }`
3. Leads faturamento: `{ faturamento, qtdLeads, classificados, desclassificados, taxa }`
4. Leads por Closer: `{ closer, qtdLeads, classificados, desclassificados, taxa }`

**AnalyticsAtendimento** — 3 seções accordion:
1. Reuniões por SDR: `{ periodo, sdr, ra, rr, wons, taxa }`
2. Contato por SDR: `{ periodo, sdr, semContato, contato, taxa, tempoMedio }`
3. Reunião por Closer: `{ periodo, closer, rr, wons, taxa }`

**AnalyticsCustos** — 5 seções accordion:
1. Custo por Período: `{ periodo, qtdLeads, precoLead, qtdQual, precoQual, qtdDesq, precoDesq }`
2. Custo por Campanha (com sub-agrupamento Campanha/Conjunto/Anúncio): `{ nome, qtdLeads, precoLead, qtdQual, precoQual, qtdDesq, precoDesq }`
3. Custo por Classificação: `{ periodo, mql1, precoMql1, mql2, precoMql2, mql3, precoMql3 }`
4. Ticket Médio por Closer: `{ periodo, closer, ticket }`
5. Custo por No-show/RR/RA/WON: `{ periodo, qtdNoshow, custoNoshow, qtdRR, custoRR, qtdRA, custoRA, qtdWon, custoWon }`

#### Comparação Dinâmica
Usa o tipo `ComparableMetric`:

```ts
type ComparableMetric = {
  key: string;           // identificador único
  label: string;         // nome exibido
  type: "number" | "percentage" | "currency";
  panelAData: { name: string; value: number }[];  // dados mock Painel A
  panelBData: { name: string; value: number }[];  // dados mock Painel B
};
```

Cada página define suas métricas comparáveis:
- **Leads** (10 métricas): leads_periodo, taxa_sucesso, taxa_sql, receita_media, taxa_descarte, mql1, mql2, mql3, classificados, desclassificados
- **Atendimento** (8 métricas): reunioes_agendadas, taxa_ra, taxa_contato, tempo_agendamento, tempo_fechamento, taxa_noshow, taxa_rr, taxa_bants
- **Custos** (7 métricas): roas, faturamento, ticket_medio, custo_campanha, custo_lead_qual, custo_ra_rr_won, leads_campanha

---

## 3. Filtros

Cada página tem seu componente de filtros, todos com **estado local** (não compartilhado):

| Filtro | Página | Campos |
|--------|--------|--------|
| `LeadsFilters` | Leads | Período (DateRange), Campanha, Source |
| `AtendimentoFilters` | Atendimento | Período (DateRange), Time (Closers/SDRs), Colaborador |
| `CustosFilters` | Custos | Período (DateRange), Campanha, Conjunto de Anúncios, Anúncios, Closer |
| `PeriodFilter` | Todos | DateRange picker com shortcuts (7d/15d/30d/90d) |

**Observação crítica:** Os filtros atualmente NÃO alteram os dados exibidos. São componentes visuais sem lógica de filtragem real.

Na aba **Comparação**, cada painel (A e B) recebe uma cópia independente dos filtros da página.

---

## 4. Entidades de Domínio (a serem criadas para conexão real)

Com base nos dados mock, as seguintes entidades de domínio podem ser identificadas:

### Lead
- Classificação: MQL1 / MQL2 / MQL3
- Status: Qualificado / Desqualificado
- Faixa de Faturamento: < R$100k / R$100k-1M / > R$1M
- Source: Google, LinkedIn, Facebook, Orgânico
- Campanha associada

### Reunião (já existe em `analytics.reuniao` via Supabase)
- SDR responsável
- Closer responsável
- Data agendada / realizada
- Lead associado (lead_number / lead_id)
- Status implícito: Agendada → Realizada (RR) / No-Show

### Won (já existe em `analytics.wons` via Supabase)
- Closer responsável
- SDR responsável
- Valor
- Data do won
- Lead associado

### Campanha
- Nome
- Conjunto de Anúncios
- Anúncios individuais
- Custo total
- Leads gerados

### Colaborador (já existe em `dashboard_users`)
- Nome, Foto
- Tipo: SDR / Closer
- Meta individual
- Meta faturamento/dia

---

## 5. Funções RPC Existentes no Supabase (relevantes)

| Função | Descrição | Retorno |
|--------|-----------|---------|
| `get_sdr_reunioes` | Reuniões realizadas por SDR em período | `{ sdr_id, data_realizada }[]` |
| `get_closer_wons` | Wons por closer em período | `{ closer_id, valor, created_at, data_won }[]` |
| `get_sdr_daily_wons_count` | Contagem diária de wons por SDR | `{ sdr_id, won_count }[]` |
| `get_sdr_reunioes_detail` | Detalhes das reuniões de um SDR | Inclui closer_id, lead_id, datas |
| `get_closer_wons_detail` | Detalhes dos wons de um closer | Inclui sdr_id, lead_id, valor |
| `count_leads_by_phone` | Leads duplicados por telefone | `{ leadNumber, telefone }[]` |
| `get_referral_history` | Histórico de indicações de um SDR | JSON complexo |

---

## 6. Gaps para Conexão Real

### Dados que NÃO existem no banco:
1. **Leads com classificação (MQL1/2/3)** — não há tabela pública de leads
2. **Campanhas e custos** — não há tabelas de campanhas, conjuntos, anúncios
3. **Métricas de contato** (taxa de contato, tempo primeiro contato)
4. **Dados de BANTs** (qualificação BANT)
5. **Faixa de faturamento dos leads**
6. **Dados de sazonalidade/volume** por hora/dia/semana

### Dados que EXISTEM (schema `analytics`):
1. **Reuniões** (`analytics.reuniao`) — via RPCs
2. **Wons** (`analytics.wons`) — via RPCs
3. **Leads formulário** (`analytics.leads_formulario`) — apenas via `count_leads_by_phone`
4. **Indicações** (`analytics.formulario_indicacao` + `analytics.leads_indicacao`)
5. **Usuários do dashboard** (`dashboard_users`) — SDRs e Closers

### Dados acessíveis via API externa:
- **Nutshell CRM** — leads, atividades, contatos (via Edge Functions com `NUTSHELL_API_KEY`)
- **Meta Ads** — campanhas, custos, leads (via `META_ACCESS_TOKEN` + `META_AD_ACCOUNT_ID`)

---

## 7. Tecnologias de Visualização

- **Recharts**: BarChart, AreaChart, PieChart, XAxis custom ticks
- **Shadcn/UI Chart**: `ChartContainer`, `ChartTooltip` (wrapper do Recharts)
- **Tabelas**: Shadcn `Table` com `Accordion` colapsável
- **Cards**: Shadcn `Card` com layout customizado
- **Filtros**: Shadcn `Select`, `Popover` + `Calendar` (react-day-picker)
- **Comparação**: Shadcn `Command` (multiselect), `Collapsible`, `Badge`
