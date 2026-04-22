CREATE TABLE IF NOT EXISTS public.dynamic_ui_layout (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  data_source_type TEXT NOT NULL,
  field_metadata_source_type TEXT NOT NULL DEFAULT 'none',
  field_metadata_entity_type TEXT,
  field_metadata_status_id INTEGER,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.dynamic_ui_layout ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_dynamic_ui_layout_entity_type
  ON public.dynamic_ui_layout (entity_type);

CREATE INDEX IF NOT EXISTS idx_dynamic_ui_layout_active
  ON public.dynamic_ui_layout (ativo);

CREATE INDEX IF NOT EXISTS idx_dynamic_ui_layout_code_active
  ON public.dynamic_ui_layout (code, ativo);

DROP POLICY IF EXISTS "Authenticated users can view active dynamic ui layouts" ON public.dynamic_ui_layout;
CREATE POLICY "Authenticated users can view active dynamic ui layouts"
ON public.dynamic_ui_layout
FOR SELECT
TO authenticated
USING (ativo = true);

DROP POLICY IF EXISTS "Admins can manage dynamic ui layouts" ON public.dynamic_ui_layout;
CREATE POLICY "Admins can manage dynamic ui layouts"
ON public.dynamic_ui_layout
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.set_dynamic_ui_layout_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_dynamic_ui_layout_updated_at ON public.dynamic_ui_layout;
CREATE TRIGGER trg_dynamic_ui_layout_updated_at
BEFORE UPDATE ON public.dynamic_ui_layout
FOR EACH ROW
EXECUTE FUNCTION public.set_dynamic_ui_layout_updated_at();

DROP FUNCTION IF EXISTS public.get_dynamic_ui_layout(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.get_dynamic_ui_layout(
  p_id UUID DEFAULT NULL,
  p_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_layout JSONB;
BEGIN
  SELECT jsonb_build_object(
    'id', l.id,
    'code', l.code,
    'label', l.label,
    'entity_type', l.entity_type,
    'data_source_type', l.data_source_type,
    'field_metadata_source_type', l.field_metadata_source_type,
    'field_metadata_entity_type', l.field_metadata_entity_type,
    'field_metadata_status_id', l.field_metadata_status_id,
    'config', l.config,
    'ativo', l.ativo,
    'created_at', l.created_at,
    'updated_at', l.updated_at
  )
  INTO v_layout
  FROM public.dynamic_ui_layout l
  WHERE (p_id IS NULL OR l.id = p_id)
    AND (p_code IS NULL OR l.code = p_code)
    AND (
      l.ativo = true
      OR public.has_role(auth.uid(), 'admin')
    )
  ORDER BY l.updated_at DESC
  LIMIT 1;

  RETURN COALESCE(v_layout, '{}'::jsonb);
END;
$$;