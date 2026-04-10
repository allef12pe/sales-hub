import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

async function getN8nCredentials() {
  const { data, error } = await supabase
    .from("analytics.integracoes" as any)
    .select("apikey, header")
    .eq("servico", "n8n")
    .single();
  if (error) {
    // Fallback: try RPC or direct query
    const { data: d2, error: e2 } = await supabase.rpc("get_n8n_credentials" as any);
    if (e2) throw e2;
    return d2 as { apikey: string; header: string };
  }
  return data as { apikey: string; header: string };
}

export interface AgendaSlot {
  inicio: string;
  fim: string;
}

export function useReuniaoAgenda(email: string | null) {
  return useQuery({
    queryKey: ["reuniao-agenda", email],
    queryFn: async (): Promise<AgendaSlot[]> => {
      if (!email) return [];

      // Get n8n credentials
      let apikey: string;
      let header: string;
      try {
        const creds = await getN8nCredentials();
        apikey = creds.apikey;
        header = creds.header;
      } catch {
        // Fallback hardcoded header name
        apikey = "";
        header = "x-n8n-token";
      }

      const response = await fetch("https://ops.metodo12p.com.br/webhook/consultar-agenda", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apikey ? { [header]: apikey } : {}),
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        throw new Error(`Erro ao consultar agenda: ${response.status}`);
      }

      const data = await response.json();
      return Array.isArray(data) ? data : data?.slots ?? data?.horarios ?? [];
    },
    enabled: !!email,
    staleTime: 60_000,
    retry: 1,
  });
}
