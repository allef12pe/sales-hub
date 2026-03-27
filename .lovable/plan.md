

# Comparação Dinâmica com Seleção de Métricas

## Resumo
Refatorar o `ComparacaoPaineis` para que o usuário selecione via multiselect quais métricas quer comparar. Cada página passa sua lista de métricas disponíveis (com dados mock). Para cada métrica selecionada, renderiza-se um par de gráficos (Painel A vs Painel B) + gráfico de diferença.

## Estrutura

### 1. Definir config de métricas por página

Cada página passa um array `availableMetrics` ao `ComparacaoPaineis`:

```text
type ComparableMetric = {
  key: string;           // ex: "leads_periodo"
  label: string;         // ex: "Leads no Período"
  type: "number" | "percentage" | "currency";
  panelAData: { name: string; value: number }[];
  panelBData: { name: string; value: number }[];
}
```

**Leads** (~10 métricas): Leads no Período, Taxa de Sucesso, Taxa SQL, Receita Média, Taxa de Descarte, MQL1, MQL2, MQL3, Classificados, Desclassificados.

**Atendimento** (~8 métricas): Reuniões Agendadas, Taxa RA, Taxa de Contato, Tempo Médio Agendamento, Tempo Médio Fechamento, Taxa No-Show, Taxa RR, Taxa BANTs.

**Custos** (~7 métricas): ROAS, Faturamento, Ticket Médio, Custo por Campanha, Custo por Lead Qualificado, Custo RA/RR/WON, Leads por Campanha.

### 2. Refatorar `ComparacaoPaineis`

- **Props**: `panelFilters: ReactNode`, `availableMetrics: ComparableMetric[]`
- **Topo**: Multiselect (checkboxes em Popover) para escolher métricas a comparar
- **Corpo**: Para cada métrica selecionada, renderiza:
  - Título da métrica
  - Grid 2 colunas com gráfico Painel A e Painel B (BarChart vertical simples com os valores)
  - Gráfico de diferença (BarChart horizontal mostrando A vs B)
- Se nenhuma métrica selecionada, exibe mensagem "Selecione métricas para comparar"

### 3. Multiselect component

Usar `Popover` + `Command` (shadcn) com checkboxes para selecionar múltiplas métricas. Exibir badges das métricas selecionadas no trigger.

### 4. Atualizar as 3 páginas

Cada página define seu array de `availableMetrics` com dados mock e passa ao `ComparacaoPaineis`:
```
<ComparacaoPaineis 
  panelFilters={<LeadsFilters />} 
  availableMetrics={LEADS_METRICS} 
/>
```

## Arquivos
- **Editar**: `src/components/comercial/ComparacaoPaineis.tsx` (refatorar para receber e renderizar métricas dinâmicas)
- **Editar**: `src/pages/ComercialLeads.tsx` (definir LEADS_METRICS)
- **Editar**: `src/pages/ComercialAtendimento.tsx` (definir ATENDIMENTO_METRICS)
- **Editar**: `src/pages/ComercialCustos.tsx` (definir CUSTOS_METRICS)

