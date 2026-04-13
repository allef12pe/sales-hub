

# Plano: Botão de Permissões Padrão em Times, Funções e Usuários

## Resumo

Adicionar um botão "Permissões" ao lado do botão de edição em 3 páginas (AdminTimes, AdminUsuarios, e uma nova AdminFuncoes). Ao clicar, abre um modal listando todas as permissões do sistema com um seletor de escopo para cada uma. As permissões padrão definidas aqui serão usadas quando um usuário tiver "Padrão do time" ou "Padrão da função" selecionado na aba de permissões.

## Modelo de Dados

Atualmente `usuarios_permissoes` armazena permissões por `usuario_id`, `role_id` ou `time_id`. Para permissões padrão de time e função, usaremos registros com `usuario_id = NULL` + `time_id` ou `role_id` preenchido. Isso já é suportado pela tabela existente.

Precisamos de 2 novas RPCs:
- **`get_default_permissions_by_entity`**: Retorna permissões padrão de um time ou role (WHERE usuario_id IS NULL AND time_id/role_id = X)
- **`set_default_permissions`**: Recebe entity_type ('time'|'role'), entity_id, e array de {permissao, escopo}. Deleta existentes e insere novos.

## Permissões Disponíveis (catálogo)

Extraídas de `analytics.permissoes`: lead.criar, lead.ver, lead.editar, lead.deletar, reuniao.ver, reuniao.marcar, reuniao.cancelar, reuniao.confirmar, reuniao.noshow, reuniao.receber, reuniao.editar, agenda.ver, agenda.editar, won.lancar, won.editar, won.deletar, segmento.criar, segmento.editar, segmento.deletar, usuario.editar, usuario.deletar.

## Componentes

### 1. `DefaultPermissoesModal` (novo componente compartilhado)
- Props: `entityType: 'time' | 'role' | 'usuario'`, `entityId: number`, `entityName: string`, `open`, `onOpenChange`
- Lista todas as permissões com labels em português
- Para **times**: escopo = Próprio, Todos, Personalizado
- Para **funções (roles)**: escopo = Próprio, Todos, Personalizado
- Para **usuários**: escopo = Próprio, Todos, Personalizado, Padrão da Função, Padrão do Time (+ seletor de time se tiver múltiplos)
- Botão "Salvar" persiste via RPC

### 2. Alterações em `AdminTimes.tsx`
- Adicionar botão `Shield` (ícone) ao lado do `Pencil` em cada linha
- Ao clicar, abre `DefaultPermissoesModal` com `entityType='time'`

### 3. Nova página `AdminFuncoes.tsx`
- Tabela listando roles de `analytics.roles` (SDR, Closer, Admin, etc.)
- Cada linha tem botão de editar (nome) e botão de permissões
- Ao clicar permissões, abre `DefaultPermissoesModal` com `entityType='role'`
- Rota: `/configuracoes/admin/funcoes`

### 4. Alterações em `AdminUsuarios.tsx`
- Adicionar botão `Shield` ao lado do `Pencil` em cada linha
- Ao clicar, abre `DefaultPermissoesModal` com `entityType='usuario'`
- Opções adicionais: Padrão da Função e Padrão do Time

### 5. Rota em `App.tsx`
- Adicionar rota `/configuracoes/admin/funcoes` -> `AdminFuncoes`

### 6. Link na sidebar/configurações
- Adicionar link "Funções" no menu de administração

## Migração SQL

Uma migração com:
1. `get_default_permissions_by_entity(p_entity_type text, p_entity_id bigint)` - retorna permissões padrão
2. `set_default_permissions(p_entity_type text, p_entity_id bigint, p_permissions jsonb)` - sincroniza permissões padrão
3. Para usuários: `get_user_custom_permissions(p_usuario_id bigint)` e `set_user_permissions(p_usuario_id bigint, p_permissions jsonb)`

## Detalhes Técnicos

**Armazenamento em `usuarios_permissoes`:**
- Padrão de time: `usuario_id = NULL, time_id = X, role_id = NULL, permissao = 'lead.ver', escopo = 'proprio'`
- Padrão de função: `usuario_id = NULL, role_id = X, time_id = NULL, permissao = 'lead.ver', escopo = 'todos'`
- Permissão direta de usuário: `usuario_id = X, permissao = 'lead.ver', escopo = 'proprio'`

**Labels das permissões (português):**
- lead.criar -> "Criar leads"
- lead.ver -> "Ver leads"
- lead.editar -> "Editar leads"
- lead.deletar -> "Deletar leads"
- reuniao.ver -> "Ver reuniões"
- reuniao.marcar -> "Marcar reunião"
- (etc. para todas as 21 permissões)

**Agrupamento no modal:**
- Leads: lead.*
- Reuniões: reuniao.*, agenda.*
- Comercial: won.*
- Administração: segmento.*, usuario.*

