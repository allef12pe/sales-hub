

# Plano: Refatorar Editor de Permissões

## Resumo das mudanças

Refatorar completamente o `PermissaoEditorView` e `PermissaoSection` para implementar: barra fixa com botões de ação, lista rolável, seleção de usuários com checkbox, seletor de tipo de permissão por usuário, ação em massa e cards clicáveis.

---

## 1. PermissaoSection — Card clicável sem Switch/botão

Remover o `Switch` e o botão "Editar Permissões". O card inteiro passa a ser clicável (cursor pointer, hover state) e chama `onEditPermissions` ao clicar.

**Arquivo:** `src/components/configuracoes/PermissaoSection.tsx`

---

## 2. PermissaoEditorView — Reestruturação completa

**Arquivo:** `src/components/configuracoes/PermissaoEditorView.tsx`

### Layout geral
```text
┌─ Barra fixa (sticky top) ──────────────────────────┐
│ [←] Título            [Ação em massa] [Cancelar] [Salvar] │
│ [🔍 Busca]  [Função ▼]  [Time ▼]                         │
├─ Cabeçalho da tabela (sticky abaixo) ──────────────┤
│ [☐ Selecionar] │ Usuários │ Permissão              │
├─ Lista rolável ────────────────────────────────────┤
│ [☐] João Silva  SDR     [Próprio ▼]               │
│ [☑] Maria Costa Closer  [Padrão da função ▼]      │
│ ...                                                 │
└─────────────────────────────────────────────────────┘
```

### Estado por usuário (novo modelo)
```typescript
type PermTipo = "proprio" | "padrao_funcao" | "padrao_time" | "todos" | "personalizado";

interface UserPermState {
  enabled: boolean;
  tipo: PermTipo;
  // Só usado quando tipo === "personalizado"
  segmentos: number[];
  times: number[];
  roles: number[];
  usuarios: number[];  // novo: usuários-alvo
}
```

### Seleção de usuários (checkbox)
- Novo estado `selectedUserIds: Set<number>`
- Checkbox "Selecionar todos" no cabeçalho:
  - Se todos os filtrados estão selecionados → checked
  - Se apenas alguns estão selecionados → mostrar ícone `-` (Minus) indicando seleção parcial
  - Ao clicar: se todos selecionados → desseleciona todos filtrados; senão → seleciona todos filtrados
  - Se filtro muda, seleções anteriores permanecem
- Cada linha tem um `Checkbox` individual

### Botão "Ação em massa"
- Habilitado apenas quando `selectedUserIds.size > 0`
- Ao clicar abre um `Dialog` com:
  - Switch ativar/desativar (aplica `enabled` a todos selecionados)
  - Seletor de tipo de permissão (mesmo dropdown dos usuários individuais)
  - Botão "Aplicar" que modifica o `userPerms` de todos os selecionados

### Seletor de permissão por usuário (coluna "Permissão")
- Um `Select` com as opções:
  - **Próprio** → escopo "proprio"
  - **Padrão da função** → escopo "role" (usa o role_id do próprio usuário)
  - **Padrão do time** → escopo "time" (usa o time_id do próprio usuário)  
  - **Todos** → escopo "all"
  - **Personalizado** → abre modal de edição granular

### Barra fixa
- Botões Cancelar e Salvar movidos do footer para a barra fixa
- Botão "Ação em massa" ao lado, desabilitado se nenhum selecionado
- Remover "Ativar todos" / "Desativar todos"

### Footer
- Remover completamente (botões agora na barra fixa)

---

## 3. Modal "Personalizado" — novo componente

**Arquivo:** `src/components/configuracoes/PermissaoCustomModal.tsx`

Um `Dialog` que abre ao selecionar "Personalizado" no seletor de permissão. Contém `Tabs` com 4 abas:

- **Funções** — lista de roles com checkboxes
- **Times** — lista de times com checkboxes
- **Segmentos** — lista de segmentos com checkboxes
- **Usuários** — lista de usuários com checkboxes (multi-select)

Ao confirmar, atualiza o `UserPermState` do usuário com os IDs selecionados.

---

## 4. Modal "Ação em Massa" — novo componente

**Arquivo:** `src/components/configuracoes/AcaoMassaModal.tsx`

`Dialog` com:
- Switch ativar/desativar
- Seletor de tipo de permissão (mesmo que o individual, incluindo "Personalizado" que abre nested modal)
- Botão "Aplicar a X usuários"

---

## 5. Persistência (handleSave)

A lógica de diff existente será adaptada para o novo modelo de `tipo`:
- `proprio` → insere com escopo "proprio"
- `padrao_funcao` → insere com escopo "role" e `role_id` do usuário
- `padrao_time` → insere com escopo "time" e `time_id` do usuário
- `todos` → insere com escopo "all"
- `personalizado` → insere N linhas (uma por segmento/time/role/usuario selecionado)

---

## Arquivos a criar/modificar

| Arquivo | Ação |
|---------|------|
| `src/components/configuracoes/PermissaoSection.tsx` | Remover Switch e botão, card clicável |
| `src/components/configuracoes/PermissaoEditorView.tsx` | Refatorar completo: barra fixa, checkboxes, seletor de permissão |
| `src/components/configuracoes/PermissaoCustomModal.tsx` | Criar — modal com tabs para edição granular |
| `src/components/configuracoes/AcaoMassaModal.tsx` | Criar — modal de ação em massa |
| `src/pages/ConfiguracoesPermissoesLeads.tsx` | Ajustar interface do callback (remover title do handleEdit se necessário) |
| `src/pages/ConfiguracoesPermissoesReunioes.tsx` | Mesmo ajuste |

