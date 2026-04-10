

# Plano: Filtro Genérico SQL + Header com Scroll-X + Drag de Colunas

## 1. Migration SQL - Filtro Genérico via `entidade_atributo.sql_expression`

O problema atual: cada atributo tem um `CASE WHEN` hardcoded nas RPCs `get_leads_paginated` e `get_leads_kanban`. Isso viola o conceito metadata-driven.

**Solução**: Reescrever o loop de filtros para buscar o `sql_expression` diretamente da tabela `analytics.entidade_atributo` pelo `code`, e montar o WHERE dinamicamente sem CASE por atributo.

Lógica genérica (pseudocódigo SQL):
```text
FOR v_filter_rec IN jsonb_array_elements(p_filters) LOOP
  SELECT sql_expression, dado_tipo INTO v_sql_expr, v_dado_tipo
  FROM analytics.entidade_atributo
  WHERE code = v_filter_rec->>'code'
    AND entidade_tipo = 'lead';

  IF NOT FOUND THEN CONTINUE;

  -- Build: AND <sql_expression> <operador> <valor>
  -- Sanitize operator (whitelist only)
  -- Cast valor based on dado_tipo
  -- Handle 'is null', 'is not null', 'ilike' specially
  v_extra_where := v_extra_where || build_condition(v_sql_expr, op, val, tipo);
END LOOP;
```

Isso faz com que adicionar um novo atributo filtrável seja apenas um INSERT na tabela `entidade_atributo` + operadores, sem tocar em SQL das RPCs.

Ambas as RPCs (`get_leads_paginated` e `get_leads_kanban`) serão reescritas com essa lógica, removendo todos os blocos CASE hardcoded.

Os parâmetros `p_campaign`, `p_source`, `p_sdr_ids`, `p_time_ids`, `p_status_id` que eram tratados separadamente serão removidos -- tudo passa pelo `p_filters`.

**Segmentos como "filtros salvos"**: Adicionar um parâmetro `p_segmento_id bigint DEFAULT NULL`. Quando informado, buscar as condições do segmento na tabela `analytics.segmentos_condicoes` e aplicá-las como filtros adicionais usando a mesma lógica genérica.

## 2. `LeadsListView.tsx` - Header fixo vertical com scroll-x sincronizado

O header atual está em uma `<table>` separada do body. Problema: quando há scroll horizontal no body, o header não acompanha.

**Solução**: Usar um único container com `overflow-x: auto` que envolve tanto header quanto body, e fazer o header `sticky top-0` dentro desse container. Assim o header rola junto horizontalmente, mas fica fixo verticalmente.

```text
<div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto">
  <table style={{ tableLayout: "fixed" }}>
    <thead className="sticky top-0 z-10 bg-background">
      ...
    </thead>
    <tbody>
      ...
    </tbody>
  </table>
</div>
```

## 3. `LeadsListView.tsx` - Drag-and-drop para reordenar colunas

Usar `@dnd-kit/sortable` (já instalado) para tornar os headers arrastáveis. Cada `ResizableHeader` vira um `useSortable` item. Ao soltar, chama `reorderColumns(newOrder)` do hook `useLeadsColumnPreferences` (que já tem essa função implementada).

A prop `onReorderColumns` será adicionada ao `LeadsListView` e conectada ao `reorderColumns` do hook.

## Arquivos modificados

| Arquivo | Mudança |
|---|---|
| `supabase/migrations/...sql` | Reescrever filtro dinâmico genérico (lê `sql_expression` da tabela), remover CASE hardcoded, remover params separados, add `p_segmento_id` |
| `src/components/leads/LeadsListView.tsx` | Tabela única com `sticky thead`, overflow-x compartilhado, headers arrastáveis com dnd-kit |
| `src/hooks/useLeadsPaginated.ts` | Remover params separados, enviar tudo via `p_filters` |
| `src/hooks/useLeadsKanban.ts` | Idem |
| `src/hooks/useLeadsColumnPreferences.ts` | Expor `reorderColumns` (já existe) |
| `src/pages/Leads.tsx` | Passar `onReorderColumns` ao `LeadsListView` |

