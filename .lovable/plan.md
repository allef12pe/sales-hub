

# Plano: Corrigir salvamento de segmentação + Header fixo nas subviews

## Problema 1: Segmentação nao salva

**Causa raiz**: A RPC `upsert_segmento_completo` faz `INSERT INTO analytics.segmentos(nome, descricao, entidade_tipo, ativo)` mas a coluna `created_by` é NOT NULL e nao tem default. O INSERT falha com `null value in column "created_by"`.

**Correção**: Migration SQL para recriar a RPC adicionando `created_by = auth.uid()` no INSERT:

```sql
INSERT INTO analytics.segmentos(nome, descricao, entidade_tipo, ativo, created_by)
VALUES (p_nome, p_descricao, p_entidade_tipo, p_ativo, auth.uid())
```

Tambem precisa usar `DROP FUNCTION` antes para evitar conflito de assinatura (conforme estrategia RPC do projeto).

---

## Problema 2: Header fixo nas subviews

O `SubviewHeader` ja tem `sticky top-0` mas o container pai `Configuracoes.tsx` nao propaga altura corretamente. A pagina `ConfiguracoesPerfil.tsx` e as paginas de permissoes (`ConfiguracoesPermissoesLeads.tsx`, `ConfiguracoesPermissoesReunioes.tsx`) **nao usam** `SubviewHeader`.

**Correções**:

1. **`Configuracoes.tsx`**: Adicionar `h-full` ao container para que `sticky` funcione dentro de um contexto scrollavel
2. **`ConfiguracoesPerfil.tsx`**: Adicionar `SubviewHeader` com breadcrumb "Configuracoes > Perfil"
3. **`ConfiguracoesPermissoesLeads.tsx`**: Adicionar `SubviewHeader` com breadcrumb "Configuracoes > Permissoes > Leads"
4. **`ConfiguracoesPermissoesReunioes.tsx`**: Adicionar `SubviewHeader` com breadcrumb "Configuracoes > Permissoes > Reunioes"

---

## Arquivos

| Arquivo | Acao |
|---------|------|
| Migration SQL | Recriar `upsert_segmento_completo` com `created_by = auth.uid()` |
| `src/pages/Configuracoes.tsx` | Adicionar `h-full` ao container |
| `src/pages/ConfiguracoesPerfil.tsx` | Adicionar SubviewHeader |
| `src/pages/ConfiguracoesPermissoesLeads.tsx` | Adicionar SubviewHeader |
| `src/pages/ConfiguracoesPermissoesReunioes.tsx` | Adicionar SubviewHeader |

