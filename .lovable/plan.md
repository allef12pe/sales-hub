# Ajustes no Formulário Dinâmico e Admin Funil

## Problema 1: Campos cross-entidade

Hoje `status_formulario_campo` referencia `entidade_atributo` filtrado pelo mesmo `entidade_tipo`. Mas o usuário precisa, por exemplo, em um status de venda ("Aguardando Pagamento"), validar se o comprovante do pagamento (`wons_pagamento.link_comprovante`) foi preenchido, ou se o lead tem telefone.

**Solução**: Permitir que o admin selecione atributos de **qualquer** `entidade_tipo` relacionada. O modal de campos mostrará atributos agrupados por entidade (won, lead, reuniao, pagamento). A tabela `status_formulario_campo` já suporta isso — o `entidade_atributo_id` pode apontar para qualquer atributo independente do `entidade_tipo` do status.

Para leitura/escrita dos valores, a RPC `get_etapa_dados` precisa saber como resolver o vínculo:

- Atributo de `won` → busca em `wons_novo` pelo `p_entity_id`
- Atributo de `lead` → busca em `leads_formulario` pelo `lead_id` do won
- Atributo de `reuniao` → busca em `reuniao_novo` pelo won relacionado
- Atributos sem coluna real → `etapa_dados` JSONB

Isso requer ajustar as RPCs `get_etapa_dados` e `save_etapa_dados` para resolver relações. Também será necessário criar novos `entidade_atributo` para campos como `link_comprovante`, `validado` etc. (entidade_tipo = 'pagamento' ou nova).

## Problema 2: Won Status sem CRUD completo

A aba "Status de Venda" hoje só mostra uma lista estática com botão "Campos". Precisa de:

- Editar nome do status
- Excluir status (soft delete)
- Reordenar via drag-and-drop
- Definir próxima etapa

**Solução**: Criar 3 RPCs novas no banco:

- `upsert_wons_status(p_id BIGINT, p_nome TEXT, p_ordem SMALLINT)` 
- `delete_wons_status(p_id BIGINT)` — soft delete (`SET deletado = true`)
- `reorder_wons_statuses(p_ids BIGINT[])` — mesma lógica dos leads/reunião

Adicionar mutations em `useAdminMutations()`.

## Problema 3: Modal de edição unificado

Hoje o modal de edição de status (Lead/Reunião) só tem campo de nome. Precisa incluir:

1. Campo nome
2. Configuração de campos do formulário (o que hoje é o `CamposConfigModal`)
3. Próxima etapa (select com outros status)

**Solução**: Criar um modal unificado `StatusEditModal` que funciona para as 3 entidades. Conteúdo:

- Aba ou seção "Dados": nome do status
- Seção "Campos do formulário": lista de atributos com checkbox + obrigatório (atual `CamposConfigModal` embutido)
- Seção "Próxima etapa": select com outros status da mesma entidade

## Arquivos alterados


| Arquivo                            | Ação                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `supabase/migrations/xxx.sql`      | 3 RPCs novas (upsert/delete/reorder wons_status)                                                                                            |
| `src/pages/AdminFunil.tsx`         | Refatorar: WonStatusTab com drag-and-drop + edit/delete; migrar CamposConfigModal para dentro do modal de edição; aplicar a todas as 3 tabs |
| `src/hooks/useAdminCrud.ts`        | Adicionar mutations de wons_status                                                                                                          |
| `src/hooks/useStatusFormulario.ts` | Ajustar hook para buscar atributos de múltiplas entidades                                                                                   |


## Detalhes técnicos

### RPCs novas (migration)

```sql
-- upsert_wons_status
CREATE FUNCTION analytics.upsert_wons_status(p_id BIGINT, p_nome TEXT, p_ordem SMALLINT)
-- Usa tabela analytics.wons_status (colunas: id, nome, ordem, proxima_etapa, deletado)

-- delete_wons_status  
CREATE FUNCTION analytics.delete_wons_status(p_id BIGINT)
-- SET deletado = true

-- reorder_wons_statuses
CREATE FUNCTION analytics.reorder_wons_statuses(p_ids BIGINT[])
-- Mesma lógica de negativo temporário das outras entidades
```

### Modal de edição unificado

O modal terá:

- Input "Nome" (status/label/nome conforme entidade)
- Select "Próxima etapa" (lista outros status da mesma entidade)
- Seção "Campos do formulário" — checkboxes de atributos agrupados por entidade de origem, com flag obrigatório

### Campos cross-entidade no modal

O select de atributos mostrará grupos:

- **Venda**: atributos com `entidade_tipo = 'won'`
- **Lead**: atributos com `entidade_tipo = 'lead'`  
- **Reunião**: atributos com `entidade_tipo = 'reuniao'`

Todos vinculados ao mesmo `status_formulario_campo`. A RPC `get_etapa_dados` será ajustada para resolver valores de entidades relacionadas via JOINs (won→lead via `lead_id`, won→pagamento via `won_id`).