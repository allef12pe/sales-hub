

# Fix: SDR Individual - Coluna inexistente + Botão voltar

## Causa raiz
A RPC `get_sdr_individual_metrics` referencia `u.cargo` e `u.data_admissao`, mas a tabela `analytics.usuarios_provisorio` só tem: `id, created_at, nome, email, photo_url, nutshell_id, funcao, ativo`. Não existem colunas `cargo` nem `data_admissao` -- por isso retorna erro 400 e a UI mostra "SDR não encontrado".

O mapeamento de ID está correto: a URL usa o `id` interno e a RPC já faz o lookup do `nutshell_id` internamente.

## Correções

### 1. Migration SQL
Recriar `get_sdr_individual_metrics` substituindo:
- `u.cargo` por `u.funcao` (coluna que existe)
- `u.data_admissao` por `u.created_at::date` (como proxy de data de admissão)

### 2. `src/hooks/useSdrIndividual.ts`
Atualizar a interface `SdrMetrics`:
- `cargo` fica mapeado ao valor de `funcao` retornado pela RPC

### 3. `src/pages/SdrIndividualDetail.tsx`
- Adicionar botão "Voltar" no estado de "SDR não encontrado"
- Ajustar referência a `cargo` para usar o campo correto

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | Recriar RPC sem `u.cargo` / `u.data_admissao` |
| `src/pages/SdrIndividualDetail.tsx` | Botão voltar no estado vazio |

