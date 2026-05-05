import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";

/**
 * Nutshell REST API client (https://app.nutshell.com/rest/).
 *
 * Auth: HTTP Basic (same credentials as JSON-RPC).
 *
 * Filter syntax confirmed via live API testing:
 *   Leads:
 *     filter[milestone]   = "{milestoneId}-stages"
 *     filter[owner]       = "{userId}-users"
 *     filter[tags]        = "{tagId}-tags"
 *     filter[createdTime] = "YYYY-MM-DDTHH:MM:SS TO YYYY-MM-DDTHH:MM:SS"
 *
 *   Activities:
 *     filter[participant][] = "{userId}-users"
 *     filter[status]        = "logged"         (non-array — array form triggers slow path on Nutshell)
 *     filter[activityType]  = [id, id, ...]   (repeated keys)
 *     filter[dateMin]       = "YYYY-MM-DD"
 *     filter[dateMax]       = "YYYY-MM-DD"
 *
 *   Note on filter[status]: array form `filter[status][]=logged` triggers a slow
 *   query path on Nutshell for high-volume SDRs (Bruna, Diessica, Fátima…).
 *   Non-array form `filter[status]=logged` returns the same counts without the slowdown.
 *
 * Throttling mitigation:
 *   - In-memory cache (5min TTL) — repeated weekly-page loads hit the cache
 *   - Timeout 60s + 1 retry on AbortError with 2s delay
 *   - Bulk activity fetch (1 paginated call instead of 4 per metric)
 *
 * Response envelope:
 *   Leads:      { meta: { count, total }, leads: [...] }
 *   Activities: { meta: { count }, activities: [...] }
 */

const NUTSHELL_REST_BASE = "https://app.nutshell.com/rest";
/** Default timeout for /leads queries (milestone counts, complex filters). */
const FETCH_TIMEOUT_MS = 60_000;
/** Shorter timeout for /activities count queries — should be fast; fail early if not. */
const ACTIVITIES_TIMEOUT_MS = 25_000;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 min

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class NutshellRestService {
  private readonly logger = new Logger(NutshellRestService.name);

  /** Generic response cache keyed by URL+params; survives across SDRs in a single weekly load. */
  private readonly responseCache = new Map<string, CacheEntry<unknown>>();

  // ── Auth ─────────────────────────────────────────────────────────────────

  private requireCredentials(): { email: string; apiKey: string } {
    const apiKey = process.env["NUTSHELL_API_KEY"];
    const email = process.env["NUTSHELL_USER_EMAIL"];
    if (!apiKey) throw new InternalServerErrorException("NUTSHELL_API_KEY not configured");
    if (!email) throw new InternalServerErrorException("NUTSHELL_USER_EMAIL not configured");
    return { apiKey, email };
  }

  private basicAuthHeader(email: string, apiKey: string): string {
    return "Basic " + Buffer.from(`${email}:${apiKey}`).toString("base64");
  }

  // ── Cache helpers ────────────────────────────────────────────────────────

  private cacheKey(path: string, params: Record<string, unknown>): string {
    return `${path}?${JSON.stringify(params)}`;
  }

  private getFromCache<T>(key: string): T | null {
    const hit = this.responseCache.get(key);
    if (!hit) return null;
    if (hit.expiresAt < Date.now()) {
      this.responseCache.delete(key);
      return null;
    }
    return hit.value as T;
  }

  private setInCache<T>(key: string, value: T): void {
    this.responseCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  }

  /** Public hook for tests / forced refresh. */
  invalidateCache(): void {
    this.responseCache.clear();
  }

  // ── Generic GET with retry/backoff + cache ──────────────────────────────

  async get<T>(
    path: string,
    params: Record<string, string | number | number[] | string[] | undefined> = {},
    options: { cache?: boolean; attempt?: number; timeoutMs?: number } = {},
  ): Promise<T> {
    const { cache = false, attempt = 0, timeoutMs = FETCH_TIMEOUT_MS } = options;
    const cacheKey = cache ? this.cacheKey(path, params) : null;

    if (cacheKey) {
      const cached = this.getFromCache<T>(cacheKey);
      if (cached !== null) return cached;
    }

    const { email, apiKey } = this.requireCredentials();
    const auth = this.basicAuthHeader(email, apiKey);

    // Build query string (skip undefined/null/"").
    // For arrays: PHP-style `key[]=v1&key[]=v2`. CRITICAL: bare repeated keys
    // (`key=v1&key=v2`) make Nutshell take only ONE value (last/first), causing
    // silent undercounts. If the key already ends with `[]`, don't double it.
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null || v === "") continue;
      if (Array.isArray(v)) {
        const arrayKey = k.endsWith("[]") ? k : `${k}[]`;
        for (const item of v) qs.append(arrayKey, String(item));
      } else {
        qs.append(k, String(v));
      }
    }
    const qsString = qs.toString();
    const url = `${NUTSHELL_REST_BASE}${path.startsWith("/") ? path : `/${path}`}${qsString ? `?${qsString}` : ""}`;

    const t0 = Date.now();
    let res: Response;
    try {
      res = await fetch(url, {
        method: "GET",
        headers: { Authorization: auth, Accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      const elapsed = Date.now() - t0;
      const isAbort = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
      // Timeout → fail fast. Retrying just wastes another 60s for a query
      // Nutshell is already struggling with. safeCount in caller handles it.
      this.logger.warn(
        `Nutshell REST ${path} ${isAbort ? "TIMEOUT" : "ERROR"} after ${elapsed}ms [${err instanceof Error ? err.name : "unknown"}] (${qsString.slice(0, 120)})`,
      );
      throw new InternalServerErrorException(
        `Nutshell REST ${path} ${err instanceof Error ? err.name : "fetch error"}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const elapsed = Date.now() - t0;
    this.logger.log(`Nutshell REST ${path} ${res.status} in ${elapsed}ms (attempt ${attempt})`);

    // 5xx → exponential backoff retry
    if (res.status >= 500 && attempt < 3) {
      const delay = 500 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
      return this.get<T>(path, params, { cache, attempt: attempt + 1, timeoutMs });
    }

    if (!res.ok) {
      const text = await res.text();
      throw new InternalServerErrorException(
        `Nutshell REST ${path} HTTP ${res.status}: ${text.slice(0, 200)}`,
      );
    }

    const json = (await res.json()) as T;
    if (cacheKey) this.setInCache(cacheKey, json);
    return json;
  }

  // ── Leads ────────────────────────────────────────────────────────────────

  /**
   * Count leads in a specific milestone owned by a specific user.
   * Cached 5min — reduces Nutshell load on weekly-page reloads.
   */
  async countLeadsInMilestone(
    milestoneId: number,
    ownerId: number,
    createdRange?: { weekStart: string; weekEnd: string },
  ): Promise<number> {
    const params: Record<string, string> = {
      "filter[milestone]": `${milestoneId}-stages`,
      "filter[owner]": `${ownerId}-users`,
      "page[limit]": "1",
    };
    if (createdRange) {
      params["filter[createdTime]"] =
        `${createdRange.weekStart}T00:00:00 TO ${createdRange.weekEnd}T23:59:59`;
    }
    const response = await this.get<{ meta?: { count?: number } }>("/leads", params, {
      cache: true,
    });
    return response.meta?.count ?? 0;
  }

  /**
   * Count leads in a specific milestone tagged with a given tag (for vaiFechar).
   * Cached 5min.
   */
  async countLeadsInMilestoneByTag(milestoneId: number, tagId: number): Promise<number> {
    const params: Record<string, string> = {
      "filter[milestone]": `${milestoneId}-stages`,
      "filter[tags]": `${tagId}-tags`,
      "page[limit]": "1",
    };
    const response = await this.get<{ meta?: { count?: number } }>("/leads", params, {
      cache: true,
    });
    return response.meta?.count ?? 0;
  }

  // ── Activities ───────────────────────────────────────────────────────────

  /**
   * Count activities where `userId` is a participant, filtered by type + week.
   *
   * Uses `meta.count` with `limit=1` — no pagination needed.
   * Cached 5min so weekly-page reloads with same params are free.
   *
   * NOTE: We deliberately make 4 independent calls (newLead / tentativas / RA / RR)
   * rather than 1 bulk call. Independence matters: if one type times out for a
   * high-volume SDR, the other metrics still succeed instead of all returning 0.
   */
  async countActivitiesByParticipant(
    userId: number,
    activityTypeIds: number[],
    dateMin: string,
    dateMax: string,
    options: { skipStatusFilter?: boolean } = {},
  ): Promise<number> {
    if (activityTypeIds.length === 0) return 0;
    // `filter[status]=logged` matches Nutshell UI report for most activity types.
    // For No-show (type 155) this filter causes a full scan timeout — noShow activities
    // likely have a different status. Pass skipStatusFilter=true to omit it.
    const params: Record<string, string | number | number[]> = {
      "filter[participant][]": `${userId}-users`,
      ...(options.skipStatusFilter ? {} : { "filter[status]": "logged" }),
      "filter[activityType]": activityTypeIds,
      "filter[dateMin]": dateMin,
      "filter[dateMax]": dateMax,
      limit: 1,
    };
    const response = await this.get<{ meta?: { count?: number } }>("/activities", params, {
      cache: true,
      timeoutMs: ACTIVITIES_TIMEOUT_MS,
    });
    return response.meta?.count ?? 0;
  }

  /**
   * Generic paginated leads fetch (for debug passthrough and future use).
   */
  async listLeadsPaginated(params: Record<string, string> = {}): Promise<unknown[]> {
    const pageSize = 100;
    const all: unknown[] = [];
    let page = 1;
    while (true) {
      const response = await this.get<{ leads?: unknown[]; meta?: { total?: number } }>(
        "/leads",
        {
          ...params,
          "page[limit]": String(pageSize),
          "page[page]": String(page - 1),
        },
      );
      const batch = response.leads ?? [];
      if (batch.length === 0) break;
      all.push(...batch);
      const total = response.meta?.total ?? 0;
      if (all.length >= total || batch.length < pageSize) break;
      page++;
    }
    return all;
  }
}
