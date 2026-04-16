

# Formulário Dinâmico por Etapa/Status — Genérico

## Resumo
Criar um sistema que permite configurar quais campos aparecem em cada etapa/status de uma entidade (won, lead, reuniao). Usa o motor de metadados existente (`entidade_atributo`) como fonte dos campos disponíveis.

## Banco de Dados (1 migração)

### 1. Nova tabela `analytics.status_formulario_campo`
```sql
CREATE TABLE analytics.status_formulario_campo (
  id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entidade_tipo TEXT NOT NULL,        -- 'won', 'lead', 'reuniao'
  status_id BIGINT NOT NULL,          -- FK lógica para wons_status / lead_status / reuniao_status
  entidade_atributo_id BIGINT NOT NULL REFERENCES analytics.entidade_atributo(id),
  ordem     SMALLINT DEFAULT 0,
  obrigatorio BOOLEAN DEFAULT false,
  UNIQUE(entidade_tipo, status_id, entidade_atributo_id)
);
```
- Sem FK formal para status_id porque a tabela de status varia por entidade_tipo
- `entidade_tipo` alinha com `entidade_tipo.code` existente ('won', 'lead', 'reuniao')

### 2. Nova coluna `etapa_dados` nas tabelas de entidade
```sql
ALTER TABLE analytics.wons_novo ADD COLUMN IF NOT EXISTS etapa_dados JSONB DEFAULT '{}';
```
- Armazena valores de campos que não têm coluna dedicada
- Futuramente aplicável a `leads_formulario` e `reuniao_novo` quando necessário

### 3. RPCs (SECURITY DEFINER, search_path = analytics)

**`get_status_formulario(p_entidade_tipo TEXT, p_status_id BIGINT)`**
- Retorna campos do formulário com label, dado_tipo, opcoes (JOIN entidade_atributo + entidade_atributo_opcao)

**`upsert_status_formulario(p_entidade_tipo TEXT, p_status_id BIGINT, p_campos JSONB)`**
- Admin: recebe array `[{entidade_atributo_id, ordem, obrigatorio}]`, faz DELETE + INSERT

**`save_etapa_dados(p_entidade_tipo TEXT, p_entity_id BIGINT, p_dados JSONB)`**
- Recebe `{code: valor}` pairs
- Para campos com coluna real (valor, closer_id, etc): UPDATE direto
- Para campos sem coluna: merge no `etapa_dados` JSONB

**`get_etapa_dados(p_entidade_tipo TEXT, p_entity_id BIGINT, p_status_id BIGINT)`**
- Retorna campos do formulário + valores atuais (da coluna real ou de etapa_dados)

## Frontend

### 1. Hook `useStatusFormulario`
- `useStatusFormularioCampos(entidadeTipo, statusId)` — busca schema do form
- `useEtapaDados(entidadeTipo, entityId, statusId)` — busca valores atuais
- `useSaveEtapaDados(entidadeTipo, entityId)` — mutation para salvar

### 2. Componente `DynamicFormBuilder` (genérico, agnóstico de container)
```text
Props:
  entidadeTipo: 'won' | 'lead' | 'reuniao'
  statusId: number
  entityId: number
  onSaved?: () => void
  renderMode?: 'inline' | 'card'  // para uso em view ou modal
```
- Renderiza inputs baseado em `dado_tipo` do atributo (text, numeric, boolean/Switch, enum/Select, date, timestamptz)
- Asterisco em campos `obrigatorio = true`
- Botão "Salvar" com validação de obrigatórios
- Loading skeleton enquanto carrega

### 3. Integração na VendaProfileView
- Substituir o "Em breve" da tab "Dados da etapa" por `<DynamicFormBuilder entidadeTipo="won" statusId={won.status_id} entityId={won.id} />`

### 4. Configuração Admin (AdminFunil.tsx)
- Na aba de Vendas (wons_status), adicionar botão "Campos" em cada status
- Abre modal para selecionar quais `entidade_atributo` (type='won') fazem parte daquele status, com ordem e flag obrigatório

## Arquivos

| Arquivo | Ação |
|---------|------|
| `supabase/migrations/xxx.sql` | Tabela + coluna + 4 RPCs |
| `src/hooks/useStatusFormulario.ts` | Novo — hooks do formulário dinâmico |
| `src/components/shared/DynamicFormBuilder.tsx` | Novo — componente genérico |
| `src/components/vendas/VendaProfileView.tsx` | Editar — integrar na tab "etapa" |
| `src/pages/AdminFunil.tsx` | Editar — adicionar config de campos por status |
| `src/hooks/useAdminCrud.ts` | Editar — adicionar mutations de formulário |

