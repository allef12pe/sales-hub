import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import type { MetaAdsResponse, MetaAdRow, MetaDailyRow } from "@sales-hub/contracts";

interface RawAdRow {
  campaign_name?: string;
  adset_name?: string;
  ad_name?: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
}

interface RawDailyRow extends RawAdRow {
  date_start?: string;
}

interface MetaApiResponse<T> {
  data?: T[];
  paging?: { next?: string };
  error?: { message?: string; code?: number };
}

/**
 * Cliente da Meta Graph API v21.0 — endpoint /{accountPath}/insights
 *
 * Faz duas requisições em paralelo:
 *   1. Agregado por anúncio (sem time_increment)
 *   2. Diário (time_increment=1) para gráficos de spend ao longo do período
 *
 * Tudo via passthrough; nada persiste no banco.
 */
@Injectable()
export class MetaAdsService {
  private readonly logger = new Logger(MetaAdsService.name);

  /**
   * @param dateFrom YYYY-MM-DD
   * @param dateTo   YYYY-MM-DD
   */
  async getInsights(dateFrom: string, dateTo: string): Promise<MetaAdsResponse> {
    const token = process.env["META_ACCESS_TOKEN"];
    const rawAccountId = process.env["META_AD_ACCOUNT_ID"]?.trim();

    if (!token) throw new InternalServerErrorException("META_ACCESS_TOKEN não configurado");
    if (!rawAccountId) throw new InternalServerErrorException("META_AD_ACCOUNT_ID não configurado");

    // Normaliza: garante prefixo "act_"
    const accountPath = rawAccountId.startsWith("act_") ? rawAccountId : `act_${rawAccountId}`;

    const baseInsightsUrl = `https://graph.facebook.com/v21.0/${accountPath}/insights`;
    const adsParams = new URLSearchParams({
      access_token: token,
      fields: "campaign_name,adset_name,ad_name,spend,impressions,clicks",
      time_range: JSON.stringify({ since: dateFrom, until: dateTo }),
      level: "ad",
      limit: "500",
    });
    const dailyParams = new URLSearchParams({
      access_token: token,
      fields: "campaign_name,adset_name,ad_name,spend",
      time_range: JSON.stringify({ since: dateFrom, until: dateTo }),
      time_increment: "1",
      level: "ad",
      limit: "500",
    });

    const [adsRaw, dailyRaw] = await Promise.all([
      this.fetchAllPages<RawAdRow>(`${baseInsightsUrl}?${adsParams.toString()}`),
      this.fetchAllPages<RawDailyRow>(`${baseInsightsUrl}?${dailyParams.toString()}`),
    ]);

    const ads = this.aggregateAds(adsRaw);
    const daily = dailyRaw.map((row): MetaDailyRow => ({
      date: row.date_start ?? "",
      campaign_name: row.campaign_name ?? "(sem campanha)",
      adset_name: row.adset_name ?? "(sem conjunto)",
      ad_name: row.ad_name ?? "(sem anúncio)",
      spend: this.toFloat(row.spend),
    }));

    if (ads.length === 0) {
      this.logger.warn(
        `Meta insights retornou 0 rows para ${accountPath} ${dateFrom}→${dateTo}`,
      );
    }

    return { ads, daily };
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private async fetchAllPages<T>(initialUrl: string): Promise<T[]> {
    const all: T[] = [];
    let next: string | null = initialUrl;

    while (next) {
      const res = await fetch(next);
      const json = (await res.json()) as MetaApiResponse<T>;

      if (!res.ok) {
        const msg = json?.error?.message ?? JSON.stringify(json);
        if (res.status === 403 || json?.error?.code === 200) {
          throw new InternalServerErrorException(
            `Meta API permission error [${res.status}]: ${msg}. ` +
              "Token pode estar inválido ou foi gerado antes da Ad Account ser vinculada como asset. " +
              "Regenerar token no Meta Business Manager.",
          );
        }
        throw new InternalServerErrorException(`Meta API error [${res.status}]: ${msg}`);
      }

      if (json.data) all.push(...json.data);
      next = json.paging?.next ?? null;
    }

    return all;
  }

  private aggregateAds(rows: RawAdRow[]): MetaAdRow[] {
    const byKey: Record<string, MetaAdRow> = {};

    for (const row of rows) {
      const campaign = row.campaign_name ?? "(sem campanha)";
      const adset = row.adset_name ?? "(sem conjunto)";
      const ad = row.ad_name ?? "(sem anúncio)";
      const key = `${campaign}||${adset}||${ad}`;

      if (!byKey[key]) {
        byKey[key] = {
          campaign_name: campaign,
          adset_name: adset,
          ad_name: ad,
          spend: 0,
          impressions: 0,
          clicks: 0,
        };
      }

      byKey[key].spend += this.toFloat(row.spend);
      byKey[key].impressions += this.toInt(row.impressions);
      byKey[key].clicks += this.toInt(row.clicks);
    }

    return Object.values(byKey);
  }

  private toFloat(v: string | undefined): number {
    if (!v) return 0;
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }

  private toInt(v: string | undefined): number {
    if (!v) return 0;
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : 0;
  }
}
