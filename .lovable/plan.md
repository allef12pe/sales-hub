# Ajuste de Layout — VendaProfileView

## Mudanças em `src/components/vendas/VendaProfileView.tsx`

### 1. Tabs centralizadas, flutuantes e fixas

- `TabsList` recebe `w-full justify-center sticky top-0 z-10 bg-background`
- Tabs ativas com cor amarela: `data-[state=active]:bg-yellow-500 data-[state=active]:text-black`
- O conteúdo das tabs devem ser roláveis overflow-y-auto, mas as tabs devem permanecer fixas

### 2. Remover dados duplicados da tab "Informações gerais"

- Remover do grid dentro de `TabsContent value="geral"` (linhas 317-381): Valor, Cashback, Closer, Assistência, Data da venda — já estão no header
- Produto (único campo não duplicado) deve ir para o header

### 3. Header: botões de edição nos campos editáveis

- Adicionar botão Pencil amarelo ao lado de: Valor, Closer, Assistência, Lead, Data da venda, produto
- **Não** adicionar em: Criado por, Criado em, Status
- Usar o componente `InfoField` (com `onEdit`) no header ou inline com ícone amarelo

### 4. Botão de edição: posição e cor

- No `InfoField`, mover o `<Pencil>` para ficar ao lado do valor (não ao final da linha)
- Mudar cor para amarelo: `text-yellow-500 hover:text-yellow-400`

### 5. Cashback como porcentagem no header

- Exibir cashback como `{won.cashback}%` em uma `<Badge>` ao lado do valor, em vez de campo separado em reais

### 6. Remover botão de edição de Criado por, Criado em e Status

- Esses campos já não têm `onEdit` no header, mas garantir que na tab "Informações gerais" também não tenham (os duplicados serão removidos de qualquer forma)

## Arquivo editado

- `src/components/vendas/VendaProfileView.tsx`