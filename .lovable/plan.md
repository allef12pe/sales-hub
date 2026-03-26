

# Analytics Tab — Tabelas Colapsáveis com Dados de Leads

## Resumo
Criar um componente `AnalyticsLeads.tsx` que substitui o placeholder "Analytics — Em breve" na aba Analytics do `ComercialDashboard`. O componente terá 4 seções sanfona (accordion), cada uma com tabelas de dados seguindo o design da imagem de referência (fundo escuro, texto claro, coluna de destaque em amarelo).

## Componente: `src/components/comercial/AnalyticsLeads.tsx`

### 4 Seções Accordion (Shadcn `Accordion`):

**1. Novos Leads**
- Tabela "Por Período": colunas Source Channel, Jan, Fev, Mar, Abr, Mai, Jun
- Tabela "Por MQL": colunas Source Channel, MQL1, MQL2, MQL3
- Tabela "Por Disneylead e Desqualificado": colunas Source Channel, Disneylead, Desqualificado, Taxa

**2. Taxa de BANTs Qualificados e Desqualificados**
- Tabela "Por Período": colunas Source Channel, Q1, Q2, Q3, Q4
- Tabela "Por MQL": colunas Source Channel, MQL1 Conv., MQL2 Conv., MQL3 Conv.
- Tabela "Por Data": colunas Source Channel, Jan, Fev, Mar, Abr

**3. Taxas de Sucesso, SQL, Descarte**
- Tabela "Por Período": colunas Source Channel, MQL1 Conv., MQL2 Conv., MQL3 Conv., Disqualification Rate, Success (XP/Black) — igual à imagem

**4. Receita Média**
- Tabela "Por Período": colunas Source Channel, Q1, Q2, Q3, Q4, Média

### Design (baseado na imagem):
- Header de cada accordion: ícone `⇄` em amarelo + título bold + badge "Data Breakdown by Source" à direita
- Tabela com fundo `bg-card`, header uppercase `text-muted-foreground text-[10px] tracking-widest`
- Linhas com `border-b border-border/30`, hover sutil
- Última coluna (ex: "Success") em `text-primary font-bold` (amarelo destaque)
- Rows: Inbound LinkedIn, Outbound Email, Paid Search (Google), Partner Referrals

### Integração: `src/pages/ComercialDashboard.tsx`
- Substituir o placeholder da `TabsContent value="analytics"` pelo novo componente `<AnalyticsLeads />`
- Manter `ComercialFilters` no topo da aba Analytics também

## Dados Mock
Dados fictícios em arrays constantes dentro do componente, cobrindo os 4 canais (Inbound LinkedIn, Outbound Email, Paid Search, Partner Referrals).

## Arquivos
- **Criar**: `src/components/comercial/AnalyticsLeads.tsx`
- **Editar**: `src/pages/ComercialDashboard.tsx` (importar e usar na aba Analytics)

