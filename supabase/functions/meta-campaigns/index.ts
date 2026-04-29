import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("META_ACCESS_TOKEN");
    if (!accessToken) throw new Error("META_ACCESS_TOKEN not configured");

    const adAccountId = Deno.env.get("META_AD_ACCOUNT_ID")?.trim();
    if (!adAccountId) throw new Error("META_AD_ACCOUNT_ID not configured");

    const body = await req.json();
    const { date_from, date_to } = body;

    if (!date_from || !date_to) {
      throw new Error("date_from and date_to are required");
    }

    const cleanAccountId = adAccountId.replace(/^act_/, "");
    const accountPath = `act_${cleanAccountId}`;

    console.log("Meta insights request", {
      account: accountPath,
      level: "ad",
      date_from,
      date_to,
    });

    const params = new URLSearchParams({
      access_token: accessToken,
      fields: "campaign_name,adset_name,ad_name,spend,impressions,clicks",
      time_range: JSON.stringify({ since: date_from, until: date_to }),
      level: "ad",
      limit: "500",
    });

    // Second request: daily spend with ad-level breakdown
    const dailyParams = new URLSearchParams({
      access_token: accessToken,
      fields: "campaign_name,adset_name,ad_name,spend",
      time_range: JSON.stringify({ since: date_from, until: date_to }),
      time_increment: "1",
      level: "ad",
      limit: "500",
    });

    const url = `https://graph.facebook.com/v21.0/${accountPath}/insights?${params}`;
    const allData: any[] = [];
    let nextUrl: string | null = url;

    while (nextUrl) {
      const response: Response = await fetch(nextUrl);
      const json: any = await response.json();

      if (!response.ok) {
        const errorMsg = json?.error?.message || JSON.stringify(json);
        if (response.status === 403 || json?.error?.code === 200) {
          throw new Error(
            `Meta API permission error [${response.status}]: ${errorMsg}. The token might be invalid or was generated before the Ad Account was linked as an asset. Please regenerate the token in Meta Business Manager after linking the Ad Account.`
          );
        }
        throw new Error(`Meta API error [${response.status}]: ${errorMsg}`);
      }

      if (json.data) {
        allData.push(...json.data);
      }

      nextUrl = json.paging?.next || null;
    }

    if (allData.length === 0) {
      console.log("Meta insights returned no rows", { account: accountPath, date_from, date_to });
    }

    // Aggregate by campaign_name + adset_name + ad_name
    const byAd: Record<
      string,
      { campaign_name: string; adset_name: string; ad_name: string; spend: number; impressions: number; clicks: number }
    > = {};

    for (const row of allData) {
      const key = `${row.campaign_name}||${row.adset_name}||${row.ad_name}`;
      if (!byAd[key]) {
        byAd[key] = {
          campaign_name: row.campaign_name,
          adset_name: row.adset_name || "(sem conjunto)",
          ad_name: row.ad_name || "(sem anúncio)",
          spend: 0,
          impressions: 0,
          clicks: 0,
        };
      }
      byAd[key].spend += parseFloat(row.spend || "0");
      byAd[key].impressions += parseInt(row.impressions || "0", 10);
      byAd[key].clicks += parseInt(row.clicks || "0", 10);
    }

    const ads = Object.values(byAd);

    // Fetch daily spend
    const dailyUrl = `https://graph.facebook.com/v21.0/${accountPath}/insights?${dailyParams}`;
    const dailyData: any[] = [];
    let nextDailyUrl: string | null = dailyUrl;

    while (nextDailyUrl) {
      const resp: Response = await fetch(nextDailyUrl);
      const dJson: any = await resp.json();
      if (resp.ok && dJson.data) {
        dailyData.push(...dJson.data);
      }
      nextDailyUrl = dJson.paging?.next || null;
    }

    // Return daily rows with ad-level breakdown
    const daily = dailyData.map((row: any) => ({
      date: row.date_start,
      campaign_name: row.campaign_name ?? "(sem campanha)",
      adset_name: row.adset_name ?? "(sem conjunto)",
      ad_name: row.ad_name ?? "(sem anúncio)",
      spend: parseFloat(row.spend || "0"),
    }));

    return new Response(JSON.stringify({ ads, daily }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error fetching Meta campaigns:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
