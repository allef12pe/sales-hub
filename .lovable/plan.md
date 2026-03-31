

# Conectar Filtro de SDR aos Dados de Atendimento

## Resumo
Atualizar a RPC `get_atendimento_data` para aceitar um filtro opcional de SDR (via `nutshell_id`) e passar o SDR selecionado do frontend para a query.

## Mapeamento de Dados Confirmado

```text
leads_formulario.sdr_id  ──┐
reuniao_agendada.sdr_id  ──┤
bant.sdr_id              ──┼── usuarios_provisorio.nutshell_id
noshow.sdr_id            ──┤
reuniao.sdr_id           ──┤
wons.sdr_id              ──┘
```

## Passos

### 1. Atualizar RPC `get_atendimento_data`
- Adicionar parâmetro opcional `p_sdr_nutshell_id integer DEFAULT NULL`
- Em cada subquery, adicionar `AND (p_sdr_nutshell_id IS NULL OR tabela.sdr_id = p_sdr_nutshell_id)`
- Isso mantém compatibilidade: quando NULL, retorna dados de todos os SDRs

### 2. Atualizar hook `useAtendimentoDashboard`
- Aceitar `sdrNutshellId: number | null` como parâmetro adicional
- Passar para a RPC como `p_sdr_nutshell_id`
- Incluir no `queryKey` para invalidação automática

### 3. Atualizar `ComercialAtendimento.tsx`
- Converter `selectedSdrId` (id interno) para `nutshellId` usando a lista de SDRs já carregada
- Passar o `nutshellId` ao hook `useAtendimentoDashboard`

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | `CREATE OR REPLACE` da RPC com parâmetro SDR |
| `src/hooks/useAtendimentoDashboard.ts` | Adicionar parâmetro `sdrNutshellId` |
| `src/pages/ComercialAtendimento.tsx` | Mapear `selectedSdrId` → `nutshellId` e passar ao hook |

