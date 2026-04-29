DROP FUNCTION IF EXISTS public.get_sdr_weekly_metrics(bigint[], date, date);

CREATE OR REPLACE FUNCTION public.get_sdr_weekly_metrics(
  p_sdr_ids bigint[],
  p_date_min date,
  p_date_max date
)
RETURNS TABLE (sdr_id bigint, ra bigint, rr bigint, won bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, analytics
AS $$
  SELECT * FROM analytics.get_sdr_weekly_metrics(p_sdr_ids, p_date_min, p_date_max);
$$;

GRANT EXECUTE ON FUNCTION public.get_sdr_weekly_metrics(bigint[], date, date) TO authenticated;