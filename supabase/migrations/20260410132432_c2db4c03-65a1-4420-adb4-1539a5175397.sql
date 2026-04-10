
-- Drop old versions if they exist to avoid PGRST203 ambiguity
DROP FUNCTION IF EXISTS public.get_leads_paginated;
DROP FUNCTION IF EXISTS public.get_leads_kanban;
DROP FUNCTION IF EXISTS public.get_lead_statuses_ordered;

-- ============================================================
-- 1) get_leads_paginated
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_leads_paginated(
  p_usuario_id  bigint,
  p_limit        int     DEFAULT 25,
  p_offset       int     DEFAULT 0,
  p_search       text    DEFAULT NULL,
  p_campaign     text    DEFAULT NULL,
  p_source       text    DEFAULT NULL,
  p_sdr_id       bigint  DEFAULT NULL,
  p_status_id    int     DEFAULT NULL,
  p_sort_field   text    DEFAULT 'created_at',
  p_sort_dir     text    DEFAULT 'desc'
)
RETURNS TABLE(
  id              bigint,
  created_at      timestamptz,
  nome            text,
  email           text,
  telefone        text,
  empresa         text,
  faturamento     text,
  source          text,
  source_name     text,
  campaign        text,
  lead_number     bigint,
  nutshell_lead_id bigint,
  status_id       int,
  status_name     text,
  sdr_id          int,
  sdr_name        text,
  closer_id       int,
  possui100k      boolean,
  step_submitted  int,
  total_count     bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id      int;
  v_nutshell_id  bigint;
  v_is_privileged boolean;
  v_search_lower text;
  v_search_num   bigint;
BEGIN
  -- Resolve caller role & nutshell_id
  SELECT u.role_id, u.nutshell_id
    INTO v_role_id, v_nutshell_id
    FROM analytics.usuarios u
   WHERE u.id = p_usuario_id;

  v_is_privileged := v_role_id IN (3, 4, 5); -- Admin, Supervisor, Gerente

  -- Prepare search
  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_search_lower := lower(trim(p_search));
    BEGIN
      v_search_num := v_search_lower::bigint;
    EXCEPTION WHEN OTHERS THEN
      v_search_num := NULL;
    END;
  ELSE
    v_search_lower := NULL;
  END IF;

  RETURN QUERY
  SELECT
    lf.id::bigint,
    lf.created_at,
    lf.nome::text,
    lf.email::text,
    lf.telefone::text,
    lf.empresa::text,
    lf.faturamento::text,
    lf.source::text,
    src.nome::text AS source_name,
    lf.campaign::text,
    lf."leadNumber"::bigint AS lead_number,
    lf.nutshell_lead_id::bigint,
    lf.status_id::int,
    ls.status::text AS status_name,
    lf.sdr_id::int,
    u_sdr.nome::text AS sdr_name,
    lf.closer_id::int,
    lf.possui100k::boolean,
    lf.step_submitted::int,
    count(*) OVER()::bigint AS total_count
  FROM analytics.leads_formulario lf
  LEFT JOIN analytics.lead_status ls ON ls.id = lf.status_id
  LEFT JOIN analytics.sources src ON src.nutshell_id = lf.source::int
  LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
  WHERE
    -- Permission filter
    (v_is_privileged OR lf.sdr_id = v_nutshell_id::int OR lf.assignee_id = v_nutshell_id::int)
    -- Search filter
    AND (
      v_search_lower IS NULL
      OR lower(lf.nome) LIKE '%' || v_search_lower || '%'
      OR lower(lf.email) LIKE '%' || v_search_lower || '%'
      OR lower(lf.telefone) LIKE '%' || v_search_lower || '%'
      OR lower(lf.empresa) LIKE '%' || v_search_lower || '%'
      OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)
    )
    -- Dynamic filters
    AND (p_campaign IS NULL OR lf.campaign = p_campaign)
    AND (p_source IS NULL OR lf.source = p_source)
    AND (p_sdr_id IS NULL OR lf.sdr_id = p_sdr_id::int)
    AND (p_status_id IS NULL OR lf.status_id = p_status_id)
  ORDER BY
    CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'desc' THEN lf.created_at END DESC NULLS LAST,
    CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'asc'  THEN lf.created_at END ASC NULLS LAST,
    CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'asc'  THEN lf.nome END ASC NULLS LAST,
    CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'desc' THEN lf.nome END DESC NULLS LAST,
    CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'desc' THEN lf."leadNumber" END DESC NULLS LAST,
    CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'asc'  THEN lf."leadNumber" END ASC NULLS LAST,
    lf.id DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- ============================================================
-- 2) get_leads_kanban
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_leads_kanban(
  p_usuario_id   bigint,
  p_status_id    int     DEFAULT NULL,  -- NULL means "sem status"
  p_is_null_status boolean DEFAULT false,
  p_limit        int     DEFAULT 10,
  p_offset       int     DEFAULT 0,
  p_search       text    DEFAULT NULL,
  p_campaign     text    DEFAULT NULL,
  p_source       text    DEFAULT NULL,
  p_sdr_id       bigint  DEFAULT NULL
)
RETURNS TABLE(
  id              bigint,
  created_at      timestamptz,
  nome            text,
  email           text,
  telefone        text,
  empresa         text,
  faturamento     text,
  source          text,
  campaign        text,
  lead_number     bigint,
  nutshell_lead_id bigint,
  status_id       int,
  sdr_id          int,
  sdr_name        text,
  possui100k      boolean,
  step_submitted  int,
  total_count     bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id      int;
  v_nutshell_id  bigint;
  v_is_privileged boolean;
  v_search_lower text;
  v_search_num   bigint;
BEGIN
  SELECT u.role_id, u.nutshell_id
    INTO v_role_id, v_nutshell_id
    FROM analytics.usuarios u
   WHERE u.id = p_usuario_id;

  v_is_privileged := v_role_id IN (3, 4, 5);

  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_search_lower := lower(trim(p_search));
    BEGIN
      v_search_num := v_search_lower::bigint;
    EXCEPTION WHEN OTHERS THEN
      v_search_num := NULL;
    END;
  ELSE
    v_search_lower := NULL;
  END IF;

  RETURN QUERY
  SELECT
    lf.id::bigint,
    lf.created_at,
    lf.nome::text,
    lf.email::text,
    lf.telefone::text,
    lf.empresa::text,
    lf.faturamento::text,
    lf.source::text,
    lf.campaign::text,
    lf."leadNumber"::bigint AS lead_number,
    lf.nutshell_lead_id::bigint,
    lf.status_id::int,
    lf.sdr_id::int,
    u_sdr.nome::text AS sdr_name,
    lf.possui100k::boolean,
    lf.step_submitted::int,
    count(*) OVER()::bigint AS total_count
  FROM analytics.leads_formulario lf
  LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
  WHERE
    (v_is_privileged OR lf.sdr_id = v_nutshell_id::int OR lf.assignee_id = v_nutshell_id::int)
    AND (
      (p_is_null_status = true AND lf.status_id IS NULL)
      OR (p_is_null_status = false AND lf.status_id = p_status_id)
    )
    AND (
      v_search_lower IS NULL
      OR lower(lf.nome) LIKE '%' || v_search_lower || '%'
      OR lower(lf.email) LIKE '%' || v_search_lower || '%'
      OR lower(lf.telefone) LIKE '%' || v_search_lower || '%'
      OR lower(lf.empresa) LIKE '%' || v_search_lower || '%'
      OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)
    )
    AND (p_campaign IS NULL OR lf.campaign = p_campaign)
    AND (p_source IS NULL OR lf.source = p_source)
    AND (p_sdr_id IS NULL OR lf.sdr_id = p_sdr_id::int)
  ORDER BY lf.created_at DESC, lf.id DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- ============================================================
-- 3) get_lead_statuses_ordered
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_lead_statuses_ordered()
RETURNS TABLE(
  id    int,
  status text,
  ordem  int
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ls.id::int, ls.status::text, ls.ordem::int
  FROM analytics.lead_status ls
  ORDER BY ls.ordem ASC;
$$;
