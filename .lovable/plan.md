

# Plano: Redesign Reuniões - Abas por Status + Filtros Dinâmicos + Formulário

## Resumo

Redesenhar a página de Reuniões com abas baseadas nos status (Agendada, Realizada, No-Show, Cancelada, Retorno), filtros dinâmicos usando `DynamicFilterBuilder` (incluindo `data_realizada` e `duracao`), visualização Cards/Kanban, e formulário reformulado com busca dinâmica de leads/usuários e consulta de agenda via webhook n8n.

## 1. Migration SQL

### a) Inserir atributos `reuniao` em `analytics.entidade_atributo`

| code | label | dado_tipo | sql_expression |
|---|---|---|---|
| lead_nome | Lead | text | lf.nome |
| lead_empresa | Empresa | text | lf.empresa |
| closer_id | Closer | enum | r.closer_id |
| sdr_id | SDR | enum | r.sdr_id |
| tipo_id | Tipo | enum | r.tipo_id |
| data_inicial_agendada | Data agendada | timestamptz | r.data_inicial_agendada |
| data_realizada | Data realizada | timestamptz | r.data_realizada |
| duracao | Duração (min) | numeric | r.duracao |

Operadores correspondentes para cada tipo. Opções enum para `closer_id`/`sdr_id` (buscar de `analytics.usuarios`), `tipo_id` (buscar de `reuniao_tipo`).

### b) Reescrever RPC `get_reunioes_list`

- Usar `status_id` + JOIN `reuniao_status` (não mais `r.status` texto)
- Aceitar `p_filters jsonb`, `p_segmento_id`, `p_status_id` (para aba), `p_limit`, `p_offset`
- Usar `build_dynamic_where('reuniao', p_filters, p_segmento_id)` para filtros genéricos
- Retornar: `status_label`, `tipo_nome`, `duracao`, `bant`, `total_count`
- Ordenar por `data_inicial_agendada DESC`

### c) Criar RPC `get_reunioes_kanban`

Similar a `get_leads_kanban` mas segmentada por `status_id`, com os mesmos filtros dinâmicos.

## 2. Frontend - `DynamicFilterBuilder`

Parametrizar com `entidadeTipo` (atualmente hardcoded "lead"):
- Adicionar prop `entidadeTipo?: string` (default "lead")
- Passar para `useEntidadeAtributos(entidadeTipo)`

## 3. Frontend - `Reunioes.tsx` (redesign completo)

- **Abas por status**: Tabs com "Todas", "Agendada", "Realizada", "No-Show", "Cancelada", "Retorno" -- cada aba filtra por `status_id`
- **Toggle Cards/Kanban** (como Leads)
- **`DynamicFilterBuilder`** com `entidadeTipo="reuniao"` (inclui `data_realizada`, `duracao`)
- **Busca** server-side (lead nome, empresa)
- **Cards**: Lead nome + empresa, status badge, tipo badge, data/horário, closer, SDR, duração
- **Kanban**: Colunas por `reuniao_status`, mesma mecânica de drag

## 4. Frontend - `CriarReuniaoModal.tsx` (reformulação)

- **Remover**: Link da Reunião, Observações
- **Lead**: Combobox de busca dinâmica (debounced RPC search, mostra nome + empresa + ID)
- **Quem está marcando**: Combobox de busca de usuários
- **Agenda de quem**: Combobox de busca de usuários, ao lado de **Data e Horário**
- **Consulta de agenda**: Quando closer muda, POST `https://ops.metodo12p.com.br/webhook/consultar-agenda` com `{ email }` e header `x-n8n-token` (apikey da tabela `integracoes`). Exibir horários retornados como slots selecionáveis.

## 5. Novos hooks

- `useReunioesPaginated.ts`: Busca reuniões paginadas com filtros dinâmicos via RPC reescrita
- `useReuniaoAgenda.ts`: Consulta horários via webhook n8n

## Arquivos

| Arquivo | Ação |
|---|---|
| `supabase/migrations/...sql` | Atributos reuniao, reescrever `get_reunioes_list`, criar `get_reunioes_kanban` |
| `src/components/leads/DynamicFilterBuilder.tsx` | Adicionar prop `entidadeTipo` |
| `src/pages/Reunioes.tsx` | Redesign: abas por status, Cards/Kanban, filtros dinâmicos |
| `src/components/reunioes/CriarReuniaoModal.tsx` | Reformular: Comboboxes, consulta agenda |
| `src/components/reunioes/ReuniaoCard.tsx` | Novo componente card |
| `src/hooks/useReunioesPaginated.ts` | Novo hook paginado |
| `src/hooks/useReuniaoAgenda.ts` | Novo hook consulta agenda n8n |

