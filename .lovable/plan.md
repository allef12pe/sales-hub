

# Plano: Header fixo em todas as views

## Problema
O `sticky top-0` nao funciona corretamente porque o `main` em `AppLayout` tem `p-6` que empurra o conteudo. As paginas Leads e Reunioes nao usam SubviewHeader e nao tem sticky. As subviews de config tem SubviewHeader mas o sticky nao funciona porque o padding do main interfere.

## Solucao

### 1. AppLayout.tsx
Remover o padding do `main` e mover para dentro de cada pagina, OU mudar para `p-0` e usar um wrapper. A abordagem mais limpa: manter `overflow-auto` no main mas remover o padding top, usando `pb-6 px-6` e colocando o header sticky com seu proprio padding.

**Abordagem escolhida**: Manter AppLayout como esta. Ajustar cada pagina para que o header fique `sticky top-0` com `bg-background` e `z-10`, e usar padding no header para compensar. Como `main` tem `overflow-auto`, sticky funciona - o header precisa ter fundo opaco para cobrir o conteudo ao scrollar.

### 2. Leads.tsx
- Envolver titulo + card de filtros em um `div` sticky com `sticky top-0 z-10 bg-background pb-4`
- Mover o padding da pagina para segmentar: header sticky com padding, conteudo abaixo sem padding top

### 3. Reunioes.tsx
- Mesmo padrao: titulo + botao "Nova Reuniao" + card de filtros dentro de um `div` sticky

### 4. PermissaoEditorView.tsx
- Ja usa SubviewHeader com sticky. Verificar se o `top-0` esta correto considerando que esta dentro de `Configuracoes.tsx` que tem padding. Ajustar o SubviewHeader para usar `pt` interno e negative margin para compensar o padding do pai.

### 5. AdminUsuarios.tsx
- Ja usa SubviewHeader. Mesmo ajuste.

### 6. SubviewHeader.tsx
- Adicionar `pt` e usar margin negativo (`-mx-4 -mt-3 md:-mx-6 md:-mt-6 px-4 md:px-6 pt-3 md:pt-6`) para que o sticky header se estenda ate as bordas do container pai e fique colado ao topo do scroll.

### Arquivos modificados

| Arquivo | Mudanca |
|---------|---------|
| `src/pages/Leads.tsx` | Envolver header+filtros em div sticky |
| `src/pages/Reunioes.tsx` | Envolver header+filtros em div sticky |
| `src/components/configuracoes/SubviewHeader.tsx` | Ajustar margins/padding para sticky funcional |
| `src/pages/Configuracoes.tsx` | Garantir `relative` no container |

