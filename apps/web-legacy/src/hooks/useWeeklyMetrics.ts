import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Usuario } from "@/hooks/useUsuarios";

export interface WeeklySdrMetrics {
  sdrId: number;
  newLeads: number;
  tentativas: number;
  semResposta: number;
  lixeira: number;
  repescagem: number;
  vaiAgendar: number;
  ra: number;
  rr: number;
  vaiFechar: number;
  won: number;
}

interface NutshellResponse {
  data?: Record<
    string,
    {
      newLead: number;
      tentativas: number;
      semResposta: number;
      lixeira: number;
      repescagem: number;
      vaiAgendar: number;
      vaiFechar: number;
    }
  >;
  error?: string;
}

interface SupabaseRow {
  sdr_id: number;
  ra: number;
  rr: number;
  won: number;
}

/**
 * Busca métricas semanais por SDR combinando Nutshell (Edge Function) e
 * Supabase (RPC analytics.get_sdr_weekly_metrics).
 *
 * - `sdrs` deve vir de `useUsuarios("SDR")` (ou cache equivalente).
 * - `weekStart` / `weekEnd` em yyyy-mm-dd (UTC-3, Brasília).
 */
export function useWeeklyMetrics(
  sdrs: Usuario[] | undefined,
  weekStart: string,
  weekEnd: string,
) {
  const sdrIds = (sdrs ?? []).map((s) => s.id);
  const nutshellIds = (sdrs ?? [])
    .map((s) => s.nutshellId)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0);

  const enabled = Boolean(sdrs && sdrs.length > 0 && weekStart && weekEnd);

  return useQuery({
    queryKey: ["weekly-metrics", weekStart, weekEnd, sdrIds, nutshellIds],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<WeeklySdrMetrics[]> => {
      const list = sdrs ?? [];

      // Em paralelo: Nutshell e Supabase
      const [nutshellRes, supaRes] = await Promise.all([
        nutshellIds.length > 0
          ? supabase.functions.invoke<NutshellResponse>("nutshell-weekly-metrics", {
              body: {
                sdrNutshellIds: nutshellIds,
                dateMin: weekStart,
                dateMax: weekEnd,
              },
            })
          : Promise.resolve({ data: { data: {} }, error: null } as { data: NutshellResponse; error: null }),
        sdrIds.length > 0
          ? supabase.rpc("get_sdr_weekly_metrics" as any, {
              p_sdr_ids: sdrIds,
              p_date_min: weekStart,
              p_date_max: weekEnd,
            } as any)
          : Promise.resolve({ data: [] as SupabaseRow[], error: null }),
      ]);

      if (nutshellRes.error) {
        console.error("nutshell-weekly-metrics error:", nutshellRes.error);
      }
      if (supaRes.error) {
        console.error("get_sdr_weekly_metrics error:", supaRes.error);
      }

      const nutshellByNutId = nutshellRes.data?.data ?? {};
      const supaRows = (supaRes.data as SupabaseRow[] | null) ?? [];
      const supaBySdrId = new Map<number, SupabaseRow>();
      for (const r of supaRows) supaBySdrId.set(Number(r.sdr_id), r);

      return list.map((u) => {
        const nut = u.nutshellId != null ? nutshellByNutId[String(u.nutshellId)] : undefined;
        const sup = supaBySdrId.get(u.id);
        return {
          sdrId: u.id,
          newLeads: nut?.newLead ?? 0,
          tentativas: nut?.tentativas ?? 0,
          semResposta: nut?.semResposta ?? 0,
          lixeira: nut?.lixeira ?? 0,
          repescagem: nut?.repescagem ?? 0,
          vaiAgendar: nut?.vaiAgendar ?? 0,
          vaiFechar: nut?.vaiFechar ?? 0,
          ra: Number(sup?.ra ?? 0),
          rr: Number(sup?.rr ?? 0),
          won: Number(sup?.won ?? 0),
        };
      });
    },
  });
}
