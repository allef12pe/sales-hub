

# Reestruturação das Tabelas Analytics

## Resumo
Substituir as 4 seções accordion atuais por 3 seções com tabelas únicas e simplificadas, removendo a seção "Receita Média".

## Alterações em `src/components/comercial/AnalyticsLeads.tsx`

### Seção 1: "Novos Leads" (substituir conteúdo atual)
Tabela única com colunas:
- Período | MQL1 | MQL2 | MQL3 | Qualificado | Desqualificado
- Linhas: Jan, Fev, Mar, Abr, Mai, Jun (dados mock numéricos)

### Seção 2: "Leads Por Campanha" (renomear "BANTs Qualificados...")
Tabela única com colunas:
- Campanha | MQL1 | MQL2 | MQL3 | Qualificado | Desqualificado
- Linhas: Inbound LinkedIn, Outbound Email, Paid Search (Google), Partner Referrals

### Seção 3: "Leads agrupados por faturamento - por período" (substituir "Taxas de Sucesso...")
Tabela única com colunas:
- Faturamento | NÃO TEM | - 30 MIL | 30 A 50 MIL | 50 A 100MIL | 100 A 250 MIL | 250 A 500 MIL | 500 MIL A 1 MILHÃO | 1 A 5 MILHÕES | 5 A 25 MILHÕES | 25 A 50 MILHÕES | +50 MILHÕES
- Linhas: Jan, Fev, Mar, Abr, Mai, Jun (dados mock)
- Tabela com scroll horizontal dado o número de colunas

### Seção 4: Receita Média → **REMOVIDA**

### Manter
- Estrutura accordion colapsável
- Design visual (header com ícone, badge, estilos de tabela)
- Componente `DataTable` reutilizável (ajustar dados/colunas)

## Arquivo modificado
- `src/components/comercial/AnalyticsLeads.tsx` — refazer dados mock e estrutura das 3 seções

