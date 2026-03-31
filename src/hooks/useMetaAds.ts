import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface MetaAdRow {
  campaign_name: string;
  adset_name: string;
  ad_name: string;
  spend: number;
  impressions: number;
  clicks: number;
}

export interface MetaDailySpend {
  date: string;
  campaign_name: string;
  adset_name: string;
  ad_name: string;
  spend: number;
}

export interface MetaAdsResult {
  ads: MetaAdRow[];
  daily: MetaDailySpend[];
}

async function fetchMetaAds(dateFrom: string, dateTo: string): Promise<MetaAdsResult> {
  const { data, error } = await supabase.functions.invoke('meta-campaigns', {
    body: { date_from: dateFrom, date_to: dateTo },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  const ads = Array.isArray(data?.ads)
    ? data.ads.map((ad: any) => ({
        campaign_name: ad.campaign_name ?? '(sem campanha)',
        adset_name: ad.adset_name ?? '(sem conjunto)',
        ad_name: ad.ad_name ?? '(sem anúncio)',
        spend: Number(ad.spend ?? 0),
        impressions: Number(ad.impressions ?? 0),
        clicks: Number(ad.clicks ?? 0),
      }))
    : [];

  const daily = Array.isArray(data?.daily)
    ? data.daily.map((d: any) => ({
        date: d.date,
        campaign_name: d.campaign_name ?? '(sem campanha)',
        adset_name: d.adset_name ?? '(sem conjunto)',
        ad_name: d.ad_name ?? '(sem anúncio)',
        spend: Number(d.spend ?? 0),
      }))
    : [];

  return { ads, daily };
}

export function useMetaAds(dateFrom: string | undefined, dateTo: string | undefined) {
  return useQuery({
    queryKey: ['meta-ads', dateFrom, dateTo],
    queryFn: () => fetchMetaAds(dateFrom!, dateTo!),
    enabled: !!dateFrom && !!dateTo,
    staleTime: 10 * 60 * 1000,
  });
}
