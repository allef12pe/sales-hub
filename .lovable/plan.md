

# Corrigir Filtro de Data para BANTs — Usar `logado_em` em vez de `created_at`

## Problema
Todos os registros da tabela `analytics.bant` possuem `created_at = 2026-03-27` (data da importação em lote). O campo correto com a data real do evento é `logado_em`, que contém datas distribuídas ao longo do período (ex: fevereiro, março). Isso faz com que a contagem de BANTs retorne 0 para qualquer filtro que não inclua o dia 27/03.

## Solução
Na RPC `get_atendimento_data`, trocar o filtro de `created_at` para `logado_em` nas 3 subqueries que envolvem a tabela `bant`:
1. **bant_total** — contagem geral
2. **bant_com_ra** — BANTs qualificados (com RA)
3. **bant_sem_ra** — BANTs desqualificados (sem RA)

## Detalhes Técnicos

```sql
-- DE:
WHERE b.created_at >= (start_date || 'T00:00:00-03:00')::timestamptz
  AND b.created_at <= (end_date || 'T23:59:59-03:00')::timestamptz

-- PARA:
WHERE b.logado_em >= (start_date || 'T00:00:00-03:00')::timestamptz
  AND b.logado_em <= (end_date || 'T23:59:59-03:00')::timestamptz
```

Aplicar em todas as 3 ocorrências de `analytics.bant` na função.

## Arquivos

| Arquivo | Ação |
|---------|------|
| Migration SQL | Recriar RPC `get_atendimento_data` — trocar `created_at` por `logado_em` nos filtros de bant |

Nenhum arquivo frontend precisa ser alterado.

