
Objetivo: corrigir a arquitetura de rolagem para que o header fique realmente fixo e o breadcrumb apareça no topo de todas as subviews, deixando rolável apenas a área de conteúdo.

O que identifiquei no código:
- `src/components/AppLayout.tsx` hoje usa `main` com `overflow-auto`. Isso faz o `main` virar o container de scroll da página inteira.
- `src/pages/Configuracoes.tsx` também usa `overflow-y-auto`, criando um segundo container de scroll.
- Várias páginas administrativas ainda usam `flex-1 overflow-y-auto` logo abaixo do `SubviewHeader`.
- Com isso, o header está preso a um pai que também rola, em vez de existir numa estrutura fixa + conteúdo interno rolável.
- `SubviewHeader` em si está com `sticky`, mas a arquitetura ao redor impede o comportamento desejado.

Correção proposta:
1. Ajustar o layout base
- Remover `overflow-auto` do `main` em `AppLayout.tsx`.
- Manter o `main` apenas como container estrutural com altura disponível.
- Se necessário, transformar o layout em uma coluna com altura controlada para permitir que cada página decida onde a rolagem acontece.

2. Corrigir a página de Configurações
- Remover `overflow-y-auto` de `src/pages/Configuracoes.tsx`.
- Transformar a página em um shell de altura total:
  - header/subheader no topo
  - conteúdo abaixo ocupando o restante
- Garantir que o `Outlet` fique dentro de uma área que permita às subviews organizarem seu próprio conteúdo.

3. Padronizar a estrutura das páginas com header fixo
Aplicar um padrão consistente:
```text
Page
├─ container h-full flex flex-col
│  ├─ Header fixo/sticky no topo
│  └─ Content area flex-1 min-h-0 overflow-y-auto
```

4. Revisar `SubviewHeader`
- Manter o `sticky top-0 z-10 bg-background`.
- Remover qualquer dependência de pais com overflow.
- Preservar margens negativas/padding compensatório apenas para alinhamento visual.
- Garantir que ele seja usado como bloco fixo do topo, não dentro de uma área que também role.

5. Ajustar as views principais
- `src/pages/Leads.tsx`
  - separar em container `h-full flex flex-col`
  - deixar o bloco do topo fixo
  - mover a listagem para um wrapper `flex-1 min-h-0 overflow-y-auto`
- `src/pages/Reunioes.tsx`
  - mesma estrutura
  - header + filtros fixos
  - grid/lista rolando abaixo

6. Ajustar as subviews de Configurações
Revisar e padronizar estas páginas para que só a área abaixo do breadcrumb role:
- `src/pages/ConfiguracoesPerfil.tsx`
- `src/pages/ConfiguracoesPermissoesLeads.tsx`
- `src/pages/ConfiguracoesPermissoesReunioes.tsx`
- `src/pages/AdminPermissoes.tsx`
- `src/pages/AdminUsuarios.tsx`
- `src/pages/AdminTimes.tsx`
- `src/pages/AdminSegmentos.tsx`
- `src/components/configuracoes/PermissaoEditorView.tsx`
- `src/pages/AdminFunil.tsx`

Em especial:
- onde hoje existe `overflow-y-auto` em wrappers inteiros da view, mover esse overflow para a área de conteúdo abaixo do header.
- páginas só com cards/seções também devem exibir breadcrumb no topo, mesmo sem tabela.

Estrutura alvo:
```text
AppLayout
└─ main (sem overflow)
   └─ página h-full flex flex-col
      ├─ SubviewHeader / header sticky
      └─ conteúdo flex-1 min-h-0 overflow-y-auto
```

Arquivos a alterar:
- `src/components/AppLayout.tsx`
- `src/pages/Configuracoes.tsx`
- `src/components/configuracoes/SubviewHeader.tsx`
- `src/pages/Leads.tsx`
- `src/pages/Reunioes.tsx`
- `src/pages/ConfiguracoesPerfil.tsx`
- `src/pages/ConfiguracoesPermissoesLeads.tsx`
- `src/pages/ConfiguracoesPermissoesReunioes.tsx`
- `src/pages/AdminPermissoes.tsx`
- `src/pages/AdminUsuarios.tsx`
- `src/pages/AdminTimes.tsx`
- `src/pages/AdminSegmentos.tsx`
- `src/pages/AdminFunil.tsx`
- `src/components/configuracoes/PermissaoEditorView.tsx`

Resultado esperado:
- o `main` não rola;
- o breadcrumb/header fica fixo no topo da view;
- somente o conteúdo abaixo dele rola;
- todas as subviews de Configurações exibem breadcrumb no topo de forma consistente.

Detalhes técnicos
- Classes-chave: `h-full`, `flex`, `flex-col`, `flex-1`, `min-h-0`, `overflow-y-auto`, `sticky top-0 z-10 bg-background`.
- `min-h-0` será importante nos filhos flex para permitir que a área interna realmente role.
- Onde houver tabelas/listas longas, o `overflow-y-auto` deve ficar no container da tabela/lista, nunca no pai do header.
