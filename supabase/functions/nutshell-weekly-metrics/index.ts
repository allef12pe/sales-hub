// Edge Function: nutshell-weekly-metrics
// Busca métricas semanais por SDR via Nutshell JSON-RPC API.
//
// Input (POST JSON):
//   {
//     sdrNutshellIds: number[];   // ids do Nutshell dos SDRs
//     dateMin: "yyyy-mm-dd";
//     dateMax: "yyyy-mm-dd";
//   }
//
// Output:
//   {
//     data: {
//       [sdrNutshellId]: {
//         newLead: number;
//         tentativas: number;
//         semResposta: number;
//         lixeira: number;
//         repescagem: number;
//         vaiAgendar: number;
//         vaiFechar: number;
//       }
//     }
//   }

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Activity type IDs
const ACT_NEW_LEAD = 87;
const ACT_TENTATIVAS = [351, 359];

// Milestone IDs
const MS_SEM_RESPOSTA = 263;
const MS_LIXEIRA = 315;
const MS_REPESCAGEM = 271;
const MS_VAI_AGENDAR = 879;
const MS_VAI_FECHAR = 311;

const ALL_MILESTONES = [
  MS_SEM_RESPOSTA,
  MS_LIXEIRA,
  MS_REPESCAGEM,
  MS_VAI_AGENDAR,
  MS_VAI_FECHAR,
];

interface MetricsBucket {
  newLead: number;
  tentativas: number;
  semResposta: number;
  lixeira: number;
  repescagem: number;
  vaiAgendar: number;
  vaiFechar: number;
}

const emptyBucket = (): MetricsBucket => ({
  newLead: 0,
  tentativas: 0,
  semResposta: 0,
  lixeira: 0,
  repescagem: 0,
  vaiAgendar: 0,
  vaiFechar: 0,
});

function basicAuthHeader(email: string, apiKey: string) {
  return "Basic " + btoa(`${email}:${apiKey}`);
}

// In-isolate cache for endpoint discovery
let cachedEndpoint: { url: string; expiresAt: number } | null = null;

async function discoverEndpoint(email: string): Promise<string> {
  if (cachedEndpoint && cachedEndpoint.expiresAt > Date.now()) {
    return cachedEndpoint.url;
  }
  const res = await fetch("https://app.nutshell.com/api/v1/json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "getApiForUsername",
      params: { username: email },
      id: "discover",
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Nutshell discovery HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  const json = await res.json() as { result?: { api?: string }; error?: { message?: string } };
  if (json.error) throw new Error(`Nutshell discovery error: ${json.error.message}`);
  const host = json.result?.api;
  if (!host) throw new Error("Nutshell discovery: api host missing in response");
  const url = `https://${host}/api/v1/json`;
  cachedEndpoint = { url, expiresAt: Date.now() + 30 * 60 * 1000 };
  return url;
}

async function rpcCall<T>(
  url: string,
  authHeader: string,
  method: string,
  params: Record<string, unknown>,
  attempt = 0,
): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authHeader,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method,
      params,
      id: `${method}-${Math.random().toString(36).slice(2, 8)}`,
    }),
  });

  // Retry on 5xx with exponential backoff
  if (res.status >= 500 && attempt < 3) {
    const delay = 500 * Math.pow(2, attempt);
    await new Promise((r) => setTimeout(r, delay));
    return rpcCall<T>(url, authHeader, method, params, attempt + 1);
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Nutshell ${method} HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = await res.json() as { result?: T; error?: { message?: string; code?: number } };
  if (json.error) {
    // Some errors are transient; retry
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
      return rpcCall<T>(url, authHeader, method, params, attempt + 1);
    }
    throw new Error(`Nutshell ${method} error: ${json.error.message ?? "unknown"}`);
  }
  return json.result as T;
}

interface ActivityStub {
  id: number;
  activityType?: { id: number };
}
interface LeadStub {
  id: number;
  milestone?: { id: number };
}

async function fetchSdrMetrics(
  url: string,
  authHeader: string,
  sdrId: number,
  dateMin: string,
  dateMax: string,
): Promise<MetricsBucket> {
  const bucket = emptyBucket();

  // Date filters in JSON-RPC: use operator strings
  // startTime supports >=, <= operators
  const startTimeMin = `>=${dateMin}T00:00:00+00:00`;
  const startTimeMax = `<=${dateMax}T23:59:59+00:00`;
  const createdTimeMin = `>=${dateMin}T00:00:00+00:00`;
  const createdTimeMax = `<=${dateMax}T23:59:59+00:00`;

  // 1) Activities: New Lead + Tentativas em uma chamada
  const activityTypeIds = [ACT_NEW_LEAD, ...ACT_TENTATIVAS];
  const activitiesQuery = {
    assignee: [{ entityType: "Users", id: sdrId }],
    activityTypeId: activityTypeIds,
    startTime: [startTimeMin, startTimeMax],
  };

  // 2) Leads: todos os milestones em uma chamada
  const leadsQuery = {
    assignee: [{ entityType: "Users", id: sdrId }],
    milestoneId: ALL_MILESTONES,
    createdTime: [createdTimeMin, createdTimeMax],
  };

  const [activities, leads] = await Promise.all([
    rpcCall<ActivityStub[]>(url, authHeader, "findActivities", {
      query: activitiesQuery,
      orderBy: "startTime",
      orderDirection: "DESC",
      limit: 250,
      page: 1,
      stubResponses: true,
    }),
    rpcCall<LeadStub[]>(url, authHeader, "findLeads", {
      query: leadsQuery,
      orderBy: "id",
      orderDirection: "DESC",
      limit: 250,
      page: 1,
      stubResponses: true,
    }),
  ]);

  // Aggregate activities
  for (const a of activities ?? []) {
    const t = a.activityType?.id;
    if (t === ACT_NEW_LEAD) bucket.newLead++;
    else if (t != null && ACT_TENTATIVAS.includes(t)) bucket.tentativas++;
  }

  // Aggregate leads by milestone
  for (const l of leads ?? []) {
    const m = l.milestone?.id;
    if (m === MS_SEM_RESPOSTA) bucket.semResposta++;
    else if (m === MS_LIXEIRA) bucket.lixeira++;
    else if (m === MS_REPESCAGEM) bucket.repescagem++;
    else if (m === MS_VAI_AGENDAR) bucket.vaiAgendar++;
    else if (m === MS_VAI_FECHAR) bucket.vaiFechar++;
  }

  return bucket;
}

// Limit concurrent SDRs to avoid overloading Nutshell
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const idx = i++;
      if (idx >= items.length) return;
      results[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return results;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate input
    const body = await req.json().catch(() => null) as
      | { sdrNutshellIds?: unknown; dateMin?: unknown; dateMax?: unknown }
      | null;
    if (!body) {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const ids = Array.isArray(body.sdrNutshellIds)
      ? body.sdrNutshellIds.filter((x) => typeof x === "number" && Number.isFinite(x)) as number[]
      : [];
    const dateMin = typeof body.dateMin === "string" ? body.dateMin : "";
    const dateMax = typeof body.dateMax === "string" ? body.dateMax : "";
    const dateRe = /^\d{4}-\d{2}-\d{2}$/;
    if (!ids.length || !dateRe.test(dateMin) || !dateRe.test(dateMax)) {
      return new Response(
        JSON.stringify({ error: "sdrNutshellIds, dateMin (yyyy-mm-dd), dateMax (yyyy-mm-dd) are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Nutshell credentials
    const NUTSHELL_API_KEY = Deno.env.get("NUTSHELL_API_KEY");
    const NUTSHELL_USER_EMAIL = Deno.env.get("NUTSHELL_USER_EMAIL");
    if (!NUTSHELL_API_KEY || !NUTSHELL_USER_EMAIL) {
      return new Response(
        JSON.stringify({ error: "Missing NUTSHELL_API_KEY or NUTSHELL_USER_EMAIL" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const auth = basicAuthHeader(NUTSHELL_USER_EMAIL, NUTSHELL_API_KEY);

    // Discover endpoint
    const url = await discoverEndpoint(NUTSHELL_USER_EMAIL);

    // Process SDRs with concurrency limit (3 in parallel — gentle on Nutshell)
    const buckets = await mapWithConcurrency(ids, 3, (sdrId) =>
      fetchSdrMetrics(url, auth, sdrId, dateMin, dateMax).catch((err) => {
        console.error(`Nutshell error for SDR ${sdrId}:`, err instanceof Error ? err.message : err);
        return emptyBucket();
      }),
    );

    const result: Record<string, MetricsBucket> = {};
    ids.forEach((id, i) => {
      result[String(id)] = buckets[i];
    });

    return new Response(JSON.stringify({ data: result }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("nutshell-weekly-metrics error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
