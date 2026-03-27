

# Ajustes no Sidebar: Divisores, Footer, Header e Acesso Mobile

## Resumo
Adicionar separadores visuais no header e footer do sidebar, reorganizar o footer (Perfil + toggle), remover o botão "Sair" do footer (migra para Perfil), e adicionar um `SidebarTrigger` fixo no canto superior esquerdo do layout principal para acesso mobile.

## Alterações

### 1. `src/components/AppSidebar.tsx`

**Header**: Adicionar `Separator` abaixo do logo (já existente, apenas acrescentar o divisor).

**Footer**: 
- Substituir o botão "Sair" por um botão "Perfil" (`User` icon do Lucide) que navega para uma futura página de perfil (ou abre popover com opção de logout)
- Adicionar `Separator` acima do footer
- Manter o `SidebarTrigger` no footer
- Layout: Perfil em cima, SidebarTrigger embaixo, separados pelo divisor do resto do conteúdo

### 2. `src/components/AppLayout.tsx`

- Adicionar um `SidebarTrigger` fixo no canto superior esquerdo, visível apenas em telas pequenas (`md:hidden`)
- Estilo minimalista: ícone de menu, posição `fixed top-3 left-3 z-50`, fundo semi-transparente com blur

## Arquivos
- **Editar**: `src/components/AppSidebar.tsx`
- **Editar**: `src/components/AppLayout.tsx`

