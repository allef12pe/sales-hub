
-- Drop old versions to avoid PGRST203 ambiguity
DROP FUNCTION IF EXISTS public.get_leads_paginated(bigint, integer, integer, text, text, text, bigint, integer, text, text);
DROP FUNCTION IF EXISTS public.get_leads_kanban(bigint, integer, boolean, integer, integer, text, text, text, integer);
DROP FUNCTION IF EXISTS public.get_leads_distinct_sources();

-- Recreate get_leads_paginated with corrected types and array filters
CREATE OR REPLACE FUNCTION public.get_leads_paginated(
  p_usuario_id bigint,
  p_limit integer DEFAULT 25,
  p_offset integer DEFAULT 0,
  p_search text DEFAULT NULL,
  p_campaign text DEFAULT NULL,
  p_source text DEFAULT NULL,
  p_sdr_ids bigint[] DEFAULT NULL,
  p_time_ids bigint[] DEFAULT NULL,
  p_status_id bigint DEFAULT NULL,
  p_sort_field text DEFAULT 'created_at',
  p_sort_dir text DEFAULT 'desc'
)
RETURNS TABLE(
  id bigint, created_at timestamptz, nome text, email text, telefone text,
  empresa text, faturamento text, source text, source_name text, campaign text,
  lead_number bigint, nutshell_lead_id bigint, status_id bigint, status_name text,
  sdr_id bigint, sdr_name text, closer_id bigint, possui100k boolean,
  step_submitted integer, total_count bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_role_id      bigint;
  v_nutshell_id  bigint;
  v_is_privileged boolean;
  v_search_lower text;
  v_search_num   bigint;
  v_all_user_ids bigint[];
BEGIN
  SELECT u.role_id, u.nutshell_id INTO v_role_id, v_nutshell_id
  FROM analytics.usuarios u WHERE u.id = p_usuario_id;

  v_is_privileged := v_role_id IN (3, 4, 5);

  -- Prepare search
  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_search_lower := lower(trim(p_search));
    BEGIN v_search_num := v_search_lower::bigint; EXCEPTION WHEN OTHERS THEN v_search_num := NULL; END;
  END IF;

  -- Merge sdr_ids + team member ids
  IF p_sdr_ids IS NOT NULL OR p_time_ids IS NOT NULL THEN
    SELECT array_agg(DISTINCT uid) INTO v_all_user_ids
    FROM (
      SELECT unnest(p_sdr_ids) AS uid
      UNION
      SELECT tm.usuario_id FROM analytics.time_membros tm WHERE p_time_ids IS NOT NULL AND tm.time_id = ANY(p_time_ids)
    ) sub
    WHERE uid IS NOT NULL;
  END IF;

  RETURN QUERY
  SELECT
    lf.id, lf.created_at,
    lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
    lf.faturamento::text, lf.source_tag::text AS source, src.nome::text AS source_name,
    lf.campaign::text, lf."leadNumber" AS lead_number, lf.nutshell_lead_id,
    lf.status_id, ls.status::text AS status_name,
    lf.sdr_id, u_sdr.nome::text AS sdr_name,
    lf.closer_id, lf.possui100k,
    lf.step_submitted::int,
    count(*) OVER()::bigint AS total_count
  FROM analytics.leads_formulario lf
  LEFT JOIN analytics.lead_status ls ON ls.id = lf.status_id
  LEFT JOIN analytics.sources src ON src.tag = lf.source_tag
  LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
  WHERE
    (v_is_privileged OR lf.sdr_id = v_nutshell_id OR lf.assignee_id = v_nutshell_id)
    AND (
      v_search_lower IS NULL
      OR lower(lf.nome) LIKE '%' || v_search_lower || '%'
      OR lower(lf.email) LIKE '%' || v_search_lower || '%'
      OR lower(lf.telefone) LIKE '%' || v_search_lower || '%'
      OR lower(lf.empresa) LIKE '%' || v_search_lower || '%'
      OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)
    )
    AND (p_campaign IS NULL OR lf.campaign = p_campaign)
    AND (p_source IS NULL OR lf.source_tag = p_source)
    AND (v_all_user_ids IS NULL OR lf.sdr_id = ANY(v_all_user_ids))
    AND (p_status_id IS NULL OR lf.status_id = p_status_id)
  ORDER BY
    CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'desc' THEN lf.created_at END DESC NULLS LAST,
    CASE WHEN p_sort_field = 'created_at' AND p_sort_dir = 'asc'  THEN lf.created_at END ASC NULLS LAST,
    CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'asc'  THEN lf.nome END ASC NULLS LAST,
    CASE WHEN p_sort_field = 'nome' AND p_sort_dir = 'desc' THEN lf.nome END DESC NULLS LAST,
    CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'desc' THEN lf."leadNumber" END DESC NULLS LAST,
    CASE WHEN p_sort_field = 'lead_number' AND p_sort_dir = 'asc'  THEN lf."leadNumber" END ASC NULLS LAST,
    lf.id DESC
  LIMIT p_limit OFFSET p_offset;
END;
$function$;

-- Recreate get_leads_kanban with corrected types and array filters
CREATE OR REPLACE FUNCTION public.get_leads_kanban(
  p_usuario_id bigint,
  p_status_id bigint DEFAULT NULL,
  p_is_null_status boolean DEFAULT false,
  p_limit integer DEFAULT 10,
  p_offset integer DEFAULT 0,
  p_search text DEFAULT NULL,
  p_campaign text DEFAULT NULL,
  p_source text DEFAULT NULL,
  p_sdr_ids bigint[] DEFAULT NULL,
  p_time_ids bigint[] DEFAULT NULL
)
RETURNS TABLE(
  id bigint, created_at timestamptz, nome text, email text, telefone text,
  empresa text, faturamento text, source text, campaign text,
  lead_number bigint, nutshell_lead_id bigint, status_id bigint,
  sdr_id bigint, sdr_name text, possui100k boolean,
  step_submitted integer, total_count bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_role_id      bigint;
  v_nutshell_id  bigint;
  v_is_privileged boolean;
  v_search_lower text;
  v_search_num   bigint;
  v_all_user_ids bigint[];
BEGIN
  SELECT u.role_id, u.nutshell_id INTO v_role_id, v_nutshell_id
  FROM analytics.usuarios u WHERE u.id = p_usuario_id;

  v_is_privileged := v_role_id IN (3, 4, 5);

  IF p_search IS NOT NULL AND p_search <> '' THEN
    v_search_lower := lower(trim(p_search));
    BEGIN v_search_num := v_search_lower::bigint; EXCEPTION WHEN OTHERS THEN v_search_num := NULL; END;
  END IF;

  IF p_sdr_ids IS NOT NULL OR p_time_ids IS NOT NULL THEN
    SELECT array_agg(DISTINCT uid) INTO v_all_user_ids
    FROM (
      SELECT unnest(p_sdr_ids) AS uid
      UNION
      SELECT tm.usuario_id FROM analytics.time_membros tm WHERE p_time_ids IS NOT NULL AND tm.time_id = ANY(p_time_ids)
    ) sub
    WHERE uid IS NOT NULL;
  END IF;

  RETURN QUERY
  SELECT
    lf.id, lf.created_at,
    lf.nome::text, lf.email::text, lf.telefone::text, lf.empresa::text,
    lf.faturamento::text, lf.source_tag::text AS source, lf.campaign::text,
    lf."leadNumber" AS lead_number, lf.nutshell_lead_id,
    lf.status_id, lf.sdr_id,
    u_sdr.nome::text AS sdr_name,
    lf.possui100k,
    lf.step_submitted::int,
    count(*) OVER()::bigint AS total_count
  FROM analytics.leads_formulario lf
  LEFT JOIN analytics.usuarios u_sdr ON u_sdr.nutshell_id = lf.sdr_id
  WHERE
    (v_is_privileged OR lf.sdr_id = v_nutshell_id OR lf.assignee_id = v_nutshell_id)
    AND (
      (p_is_null_status = true AND lf.status_id IS NULL)
      OR (p_is_null_status = false AND lf.status_id = p_status_id)
    )
    AND (
      v_search_lower IS NULL
      OR lower(lf.nome) LIKE '%' || v_search_lower || '%'
      OR lower(lf.email) LIKE '%' || v_search_lower || '%'
      OR lower(lf.telefone) LIKE '%' || v_search_lower || '%'
      OR (v_search_num IS NOT NULL AND lf."leadNumber" = v_search_num)
    )
    AND (p_campaign IS NULL OR lf.campaign = p_campaign)
    AND (p_source IS NULL OR lf.source_tag = p_source)
    AND (v_all_user_ids IS NULL OR lf.sdr_id = ANY(v_all_user_ids))
  ORDER BY lf.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$function$;

-- Fix get_leads_distinct_sources to use source_tag -> sources.tag
CREATE OR REPLACE FUNCTION public.get_leads_distinct_sources()
RETURNS TABLE(source_id text, source_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT DISTINCT lf.source_tag AS source_id, s.nome::text AS source_name
  FROM analytics.leads_formulario lf
  JOIN analytics.sources s ON s.tag = lf.source_tag
  WHERE lf.source_tag IS NOT NULL AND lf.source_tag <> ''
  ORDER BY s.nome;
$function$;

-- New RPC to update lead status (for Kanban drag-and-drop)
CREATE OR REPLACE FUNCTION public.update_lead_status_id(p_lead_id bigint, p_status_id bigint DEFAULT NULL)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path TO 'public'
AS $function$
  UPDATE analytics.leads_formulario SET status_id = p_status_id WHERE id = p_lead_id;
$function$;
