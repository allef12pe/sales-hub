

# Hierarquia Visual e Tooltip na Sidebar

## Alterações em `src/components/AppSidebar.tsx`

### 1. Indentação e tamanho de fonte hierárquico
- **Nível 1** (Métricas): tamanho padrão (`text-sm`)
- **Nível 2** (Gerencial): adicionar `pl-3 text-xs`
- **Nível 3** (Métricas de Leads, Custos, Atendimento): adicionar `pl-5 text-[11px]`

### 2. Truncamento de texto
- Adicionar `truncate` (que aplica `overflow-hidden text-ellipsis whitespace-nowrap`) nos `<span>` de texto de todos os itens
- Garantir que o container pai tenha `overflow-hidden min-w-0`

### 3. Tooltip no hover
- Importar `Tooltip, TooltipTrigger, TooltipContent, TooltipProvider` de `@/components/ui/tooltip`
- Envolver a `Sidebar` com `<TooltipProvider delayDuration={300}>`
- Envolver cada item de menu com `<Tooltip>` / `<TooltipTrigger>` / `<TooltipContent side="right">` exibindo o nome completo
- Aplicar nos 3 subitens do nível mais profundo (Métricas de Leads, Métricas de Custos, Métricas de Atendimento) e também em "Gerencial"

## Arquivos
- **Editar**: `src/components/AppSidebar.tsx`

