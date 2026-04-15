import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type LookupStatus = "idle" | "searching" | "found" | "not-found";

export interface LookupResult {
  cliente: string;
  empresa: string;
  nutshellLeadId?: number;
}

export function useNutshellLookup() {
  const [status, setStatus] = useState<LookupStatus>("idle");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [validatedId, setValidatedId] = useState<string>("");

  const search = useCallback(async (nutshellId: string) => {
    const digits = nutshellId.replace(/\D/g, "");

    if (digits.length < 1) {
      setStatus("not-found");
      setResult(null);
      setValidatedId("");
      return;
    }

    setStatus("searching");

    try {
      const { data, error } = await supabase
        .schema("analytics" as any)
        .from("leads_formulario" as any)
        .select("nome, empresa, nutshell_lead_id")
        .eq("leadNumber", Number(digits))
        .maybeSingle();

      if (error) {
        console.error("Supabase lookup error:", error.message);
        setStatus("not-found");
        setResult(null);
        setValidatedId("");
        return;
      }

      if (data) {
        const row = data as unknown as { nome: string; empresa: string; nutshell_lead_id?: number };
        let nutshellLeadId = row.nutshell_lead_id ?? undefined;

        // If DB has the lead but no nutshell_lead_id, try the API
        if (!nutshellLeadId) {
          try {
            const { data: fallback } = await supabase.functions.invoke(
              "nutshell-lookup",
              { body: { leadNumber: digits } }
            );
            if (fallback?.found && fallback.nutshellLeadId) {
              nutshellLeadId = fallback.nutshellLeadId;
            }
          } catch {}
        }

        setResult({ cliente: row.nome ?? "", empresa: row.empresa ?? "", nutshellLeadId });
        setValidatedId(digits);
        setStatus("found");
      } else {
        // Fallback to Nutshell API via Edge Function
        try {
          const { data: fallback, error: fnError } = await supabase.functions.invoke(
            "nutshell-lookup",
            { body: { leadNumber: digits } }
          );

          if (fnError) {
            console.error("Edge function error:", fnError);
          }

          if (fallback?.found) {
            setResult({
              cliente: fallback.cliente ?? "",
              empresa: fallback.empresa ?? "",
              nutshellLeadId: fallback.nutshellLeadId ?? undefined,
            });
            setValidatedId(digits);
            setStatus("found");
            return;
          }
        } catch (fnErr) {
          console.error("Nutshell fallback error:", fnErr);
        }

        setResult(null);
        setValidatedId("");
        setStatus("not-found");
      }
    } catch (err) {
      console.error("Unexpected lookup error:", err);
      setStatus("not-found");
      setResult(null);
      setValidatedId("");
    }
  }, []);

  const clearResult = useCallback(() => {
    setStatus("idle");
    setResult(null);
    setValidatedId("");
  }, []);

  return { status, result, validatedId, search, clearResult };
}
