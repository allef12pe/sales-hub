

# Página SDR Daily

## Resumo
Criar a página `/metricas/sdr/daily` com 4 tabelas baseadas nas imagens: **Resultado Geral**, **Volume de Leads**, **RA / No-show** e **Contato Efficiency**. Inclui header com título, subtítulo e botão "Metas".

## Layout

### Header
- Título: **"Daily"** (bold, grande)
- Subtítulo: "Monitoramento em tempo real de conversão e eficiência."
- Botão "Metas" com dropdown (à direita) — por enquanto só visual, sem funcionalidade

### Seção 1: Resultado Geral (card com borda, full-width)
- Ícone + título "Resultado Geral" em amarelo/primary
- Ícones de filtro e download no canto superior direito (decorativos)
- Colunas: SDR | New Leads | Tentativas | Sem Resposta | Lixeira | Repescagem | Vai Agendar | RA | **RR** (primary) | Vai Fechar | **WON** (primary)
- RR e WON em destaque (cor primary, bold)

### Seção 2: Volume de Leads (card, full-width)
- Mesma estrutura e colunas que Resultado Geral
- Dados mock diferentes

### Seção 3 e 4: Grid 2 colunas
- **RA / No-show** (esquerda): SDR | RA | No-show | RA/No-show (%) — percentual em primary
- **Contato Efficiency** (direita): SDR | New Leads | Tentativas | Sem Resposta | Lixeira | Repescagem | Vai Agendar

## Dados Mock
3 SDRs fictícios: Alex Thompson, Sarah Miller, Lucas Silva — conforme as imagens.

## Estilo
- Cards com `bg-card border-border/30 rounded-lg`
- Headers de tabela: `text-[10px] uppercase tracking-widest text-muted-foreground`
- Linhas: `hover:bg-muted/10`, texto `text-xs`
- Valores destacados (RR, WON, percentuais): `text-primary font-bold`

## Arquivos
- **Reescrever**: `src/pages/SdrDaily.tsx`

