

# Fix Layout da VendaProfileView

## Problemas identificados
1. Chevron steps está entre o título/botões e o grid de dados — deveria estar abaixo do grid
2. O container pai tem `overflow-y-auto` no nível raiz — o header deveria ser fixo (sticky) e só o conteúdo abaixo rolar
3. As tabs não estão centralizadas
4. As seções retráteis (Pagamentos, Dados da Venda, Faturamento, Perfil) estão fora das tabs, como irmãs — deveriam estar dentro do `TabsContent` de "Informações gerais"

## Solução — 1 arquivo editado

### `src/components/vendas/VendaProfileView.tsx`

**Estrutura do layout:**

```text
┌─────────────────────────────────────────┐
│ HEADER (sticky, no overflow)            │
│  ├─ Título + Botões                     │
│  ├─ Grid de dados (Valor, Closer, etc.) │
│  └─ Chevron Steps (movido para baixo)   │
├─────────────────────────────────────────┤
│ CONTEÚDO (overflow-y-auto, flex-1)      │
│  ├─ Tabs (sticky, centralizadas)        │
│  │  ├─ Dados da etapa: "Em breve"       │
│  │  └─ Informações gerais:              │
│  │     ├─ Grid editável (Produto, etc.) │
│  │     ├─ Separator                     │
│  │     ├─ Collapsible: Pagamentos       │
│  │     ├─ Collapsible: Dados da Venda   │
│  │     ├─ Collapsible: Faturamento      │
│  │     └─ Collapsible: Perfil Cliente   │
└─────────────────────────────────────────┘
```

**Mudanças específicas:**
1. Container raiz: `flex flex-col h-full min-h-0 w-full` (sem overflow)
2. Header: `shrink-0 sticky top-0 z-10 bg-background` — reordenar para: título → grid → chevron steps
3. Conteúdo: `flex-1 overflow-y-auto` com padding
4. TabsList: adicionar `w-full justify-center`
5. Mover as 4 `CollapsibleSection` (Pagamentos, Dados da Venda, Faturamento, Perfil) para dentro do `TabsContent value="geral"`, após o grid de campos editáveis
6. Remover o `<Separator />` solto entre Tabs e collapsibles

