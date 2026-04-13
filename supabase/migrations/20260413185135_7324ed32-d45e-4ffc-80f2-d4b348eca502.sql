
CREATE OR REPLACE FUNCTION public.insert_reuniao_agendada(
  p_closer_id bigint,
  p_sdr_id bigint,
  p_lead_id bigint,
  p_lead_number bigint,
  p_data_inicial timestamptz
)
RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public'
AS $$
DECLARE
  v_uid bigint;
  v_new_id bigint;
BEGIN
  PERFORM auth_check_autenticacao();
  v_uid := auth_get_usuario_id();
  PERFORM auth_check_permissao('reuniao.marcar', v_uid);

  INSERT INTO analytics.reuniao_novo (
    closer_id, sdr_id, creator_id, lead_id, lead_number,
    data_inicial_agendada, data_final_agendada, status_id
  ) VALUES (
    p_closer_id, p_sdr_id, v_uid, p_lead_id, p_lead_number,
    p_data_inicial, p_data_inicial + interval '1 hour 30 minutes',
    (SELECT id FROM analytics.reuniao_status WHERE LOWER(label) = 'agendada' LIMIT 1)
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.insert_reuniao_agendada(bigint,bigint,bigint,bigint,timestamptz) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.insert_reuniao_agendada(bigint,bigint,bigint,bigint,timestamptz) TO authenticated, service_role;
