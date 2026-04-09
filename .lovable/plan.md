# Plano: Corrigir filtro por time, edição de personalizado, padrão do time e perfil

## Problemas identificados

1. **Filtro por time não funciona**: O `filteredUsuarios` não filtra por `filterTime` porque `Usuario` não tem `time_id`. A relação usuario-time está em `analytics.time_membros`. Precisamos buscar essa relação.
2. **Editar permissão personalizada existente**: Quando o tipo já é "personalizado", clicar no Select abre o modal mas o `PermissaoCustomModal` usa `useState(initialRoles)` que só inicializa uma vez (não atualiza ao reabrir).
3. **Padrão do time com seleção de time**: Ao selecionar "Padrão do time", precisa mostrar um sub-seletor com os times do usuário. Se não tem times, desabilitar a opção e fazer fallback para "Padrão da função".
4. **Permissões no perfil em tags**: Estão como `Badge`, precisam ser formatadas em lista legível.

---

## Mudanças

### 1. Buscar membros de times — nova RPC + hook

Criar RPC `get_time_membros()` que retorna `(usuario_id, time_id)` da tabela `analytics.time_membros`. Adicionar ao `useAdminData.ts` um hook `useTimeMembros()`.

### 2. Filtro por time no `PermissaoEditorView`

Usar os dados de `time_membros` para filtrar: se `filterTime !== "all"`, manter apenas usuários que tenham uma entrada em `time_membros` com aquele `time_id`.

### 3. Botão "Editar" ao lado do seletor quando tipo é "personalizado"

Na coluna "Permissão", quando `state.tipo === "personalizado"`, exibir um botão de edição (ícone de lápis) ao lado do Select que abre o `PermissaoCustomModal`.

### 4. `PermissaoCustomModal` — sincronizar estado com props

Usar `useEffect` para re-sincronizar `selRoles`, `selTimes`, etc. quando `initialRoles`/`initialTimes` mudarem (ou quando o modal abrir).

### 5. "Padrão do time" — sub-seletor e disable

- Modificar o seletor de permissão para desabilitar "Padrão do time" se o usuário não pertence a nenhum time (via `time_membros`).
- Quando selecionado, se o usuário pertence a múltiplos times, mostrar um sub-seletor para escolher qual time.
- Se o usuário estava em "Padrão do time" mas perde o time, fazer fallback automático para "Padrão da função".
- Armazenar o `time_id` selecionado no estado do usuário para persistência.

### 6. Perfil — formatar permissões

Substituir os `Badge` por uma lista formatada com nome da permissão legível (traduzido) e escopo, em formato de tabela ou lista com ícones.

---

## Arquivos a criar/modificar


| Arquivo                                                 | Ação                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Migration SQL                                           | Nova RPC `get_time_membros`                                                      |
| `src/hooks/useAdminData.ts`                             | Adicionar `useTimeMembros` hook + interface `TimeMembro`                         |
| `src/components/configuracoes/PermissaoEditorView.tsx`  | Filtro por time, botão editar personalizado, sub-seletor padrão do time, disable |
| `src/components/configuracoes/PermissaoCustomModal.tsx` | Sincronizar estado com `useEffect` ao reabrir                                    |
| `src/pages/ConfiguracoesPerfil.tsx`                     | Formatar permissões como lista legível                                           |
