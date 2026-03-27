

# Integrar Página de Atendimento — Uma RPC é Suficiente

## Análise: Uma RPC vs Múltiplas

Na página de Leads, usamos 5 RPCs porque cada uma retornava **formatos diferentes**: uma retornava resumo (1 linha), outra séries temporais (N linhas por dia), outra por hora, outra por faturamento, outra top campanhas. Shapes de dados distintos justificam RPCs separadas.

Na página de Atendimento, **todos os dados são contagens e médias simples** — tudo cabe numa única linha de retorno. Fazer 5+ RPCs separadas geraria 5+ roundtrips de rede para buscar dados que o banco resolve numa única query. Uma RPC única é o caminho correto aqui.

**Se no futuro** precisarmos de séries temporais (ex: taxa de RA por dia, breakdown diário de no-show), aí sim criaremos RPCs adicionais.

## Plano (mantido do anterior)

### 1. Migration: RPC `get_atendimento_data(start_date, end_date)`
Retorna 1 linha com: `leads_total`, `bant_total`, `ra_total`, `rr_total`, `noshow_total`, `won_total`, `bant_com_ra`, `bant_sem_ra`, `avg_lead_to_ra_hours`, `avg_lead_to_won_days`, `avg_lead_to_bant_hours`.

Joins via `leads_formulario.nutshell_lead_id = *.lead_id` e `wons.lead_number`.

### 2. Criar `src/hooks/useAtendimentoDashboard.ts`
Hook com React Query chamando a RPC, retorna `{ data, isLoading }`.

### 3. Atualizar `ComercialAtendimento.tsx`
- Adicionar state `dateRange`, chamar hook, distribuir dados aos componentes.

### 4. Atualizar `AtendimentoFilters.tsx`
- Receber `value`/`onChange` para propagar dateRange.

### 5. Atualizar Cards e Gráficos (todos recebem props + isLoading)

| Componente | Dado |
|---|---|
| ReunioesAgendadasCard | `ra_total` |
| TaxaRaCard | `leads/ra` ou `bant/ra` |
| TaxaContatoCard | `leads/bant` |
| TempoMedioAgendamentoCard | `avg_lead_to_ra_hours` |
| TempoMedioFechamentoCard | `avg_lead_to_won_days` |
| TempoPrimeiroContatoChart | `avg_lead_to_bant_hours` |
| TaxaNoShowCard | `noshow/ra` |
| TaxaRrCard | `rr/ra` |
| TaxasConversaoChart | RA: `ra/leads`, NO-SHOW: `noshow/leads`, RR: `rr/leads` |
| EfetividadeContatoChart | Com: `bant_total`, Sem: `leads - bant` |
| TaxaBantsChart | Qualif: `bant_com_ra`, Desqualif: `bant_sem_ra` |

## Arquivos
- **Migration**: criar RPC `get_atendimento_data`
- **Criar**: `src/hooks/useAtendimentoDashboard.ts`
- **Editar**: `src/pages/ComercialAtendimento.tsx`
- **Editar**: `src/components/comercial/AtendimentoFilters.tsx`
- **Editar**: 10 componentes em `src/components/atendimento/`

