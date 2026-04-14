

# Plano: Corrigir bugs do Lead Profile

## Problemas identificados

1. **Tag não adiciona**: A RPC `add_lead_tag` faz INSERT em `analytics.lead_tags` sem fornecer `id` (bigint NOT NULL sem default). Além disso, `lead_tags.tag` tem FK para `analytics.tag(tag)`, então a tag precisa existir na tabela `analytics.tag` antes de ser vinculada. A RPC não faz esse INSERT prévio.

2. **Status não muda**: A RPC `update_lead_status_id` existe no arquivo de migração mas **não existe no banco** (migração falhou porque o `add_lead_tag` acima deu erro antes). Todas as 5 RPCs da migração precisam ser recriadas.

3. **Lead number posicionado embaixo do nome**: O `#lead_number` está em uma `<span>` abaixo do `<h1>` do nome, precisa ficar inline à esquerda.

4. **Sem texto "Adicionar tag" quando vazio**: O `TagManager` não mostra placeholder quando não há tags.

## Alterações

### 1. Migração SQL — recriar as 5 RPCs com correções

- **`add_lead_tag`**: Antes de inserir em `lead_tags`, fazer `INSERT INTO analytics.tag (tag) VALUES (p_tag) ON CONFLICT DO NOTHING`. Gerar `id` para `lead_tags` via `nextval` ou usar `DEFAULT` se adicionarmos um sequence. Solução: adicionar `DEFAULT` na coluna `id` com `ALTER TABLE analytics.lead_tags ALTER COLUMN id SET DEFAULT nextval(pg_get_serial_sequence(...))` — ou criar uma sequence nova. Mais simples: alterar a coluna para ter um default com `generated always as identity` fallback, ou simplesmente fornecer `(SELECT COALESCE(MAX(id),0)+1 FROM analytics.lead_tags)` no INSERT.
- **`remove_lead_tag`**: Sem mudanças (funciona se a RPC existir).
- **`get_all_tags`**: Buscar de `analytics.tag` em vez de `lead_tags` para incluir tags sem uso.
- **`update_lead_assignee`** e **`update_lead_status_id`**: Recriar (mesma lógica, a migração anterior falhou).

### 2. Atualizar `LeadProfileView.tsx`

- **Lead number inline**: Mover `#lead_number` para dentro da mesma linha do nome, à esquerda: `<span className="font-mono text-muted-foreground mr-1">#{lead.lead_number}</span> <h1>Nome</h1>`
- **TagManager placeholder**: Quando `tags.length === 0`, exibir texto "Adicionar tag" ao lado do botão `+`

## Arquivos

| Arquivo | Ação |
|---|---|
| Migração SQL | Recriar 5 RPCs + ALTER lead_tags.id default + fix add_lead_tag |
| `src/components/leads/LeadProfileView.tsx` | Fix layout nome/number + placeholder tags |

