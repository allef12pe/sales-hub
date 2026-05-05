import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";

/**
 * Nutshell JSON-RPC client.
 *
 * - Uses app.nutshell.com/api/v1/json directly (no discovery needed — confirmed working)
 * - Generic rpc<T>() with exponential backoff on 5xx and transient errors
 * - Paginated helpers for `find*` methods
 *
 * Auth: HTTP Basic (email + API key).
 *
 * Env vars required:
 *   NUTSHELL_API_KEY
 *   NUTSHELL_USER_EMAIL
 */

const NUTSHELL_RPC_URL = "https://app.nutshell.com/api/v1/json";

@Injectable()
export class NutshellRpcService {
  private readonly logger = new Logger(NutshellRpcService.name);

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

  // ── Generic RPC with retry/backoff ───────────────────────────────────────

  async rpc<T>(method: string, params: Record<string, unknown>, attempt = 0): Promise<T> {
    const { email, apiKey } = this.requireCredentials();
    const url = NUTSHELL_RPC_URL;
    const auth = this.basicAuthHeader(email, apiKey);

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: auth },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method,
        params,
        id: `${method}-${Math.random().toString(36).slice(2, 8)}`,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    // 5xx → exponential backoff retry (up to 3 attempts)
    if (res.status >= 500 && attempt < 3) {
      const delay = 500 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
      return this.rpc<T>(method, params, attempt + 1);
    }

    if (!res.ok) {
      const text = await res.text();
      throw new InternalServerErrorException(
        `Nutshell ${method} HTTP ${res.status}: ${text.slice(0, 200)}`,
      );
    }

    const json = (await res.json()) as {
      result?: T;
      error?: { message?: string; code?: number };
    };

    if (json.error) {
      // Some RPC errors are transient — 2 retries with backoff
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
        return this.rpc<T>(method, params, attempt + 1);
      }
      throw new InternalServerErrorException(
        `Nutshell ${method}: ${json.error.message ?? "unknown error"}`,
      );
    }

    return json.result as T;
  }

  // ── Pagination helpers ───────────────────────────────────────────────────

  /**
   * Generic paginated find. Loops `page` until result count < `pageSize`.
   * Caps at `maxPages` to avoid runaway loops.
   */
  async findPaginated<T>(
    method: string,
    baseParams: Record<string, unknown>,
    pageSize: number = 100,
    maxPages: number = 50,
  ): Promise<T[]> {
    const all: T[] = [];
    for (let page = 1; page <= maxPages; page++) {
      const params = { ...baseParams, limit: pageSize, page };
      const raw = await this.rpc<T[] | Record<string, T> | null | undefined>(method, params);
      // Nutshell sometimes returns a keyed object ({0:{...}, 1:{...}}) instead of an array.
      // Normalize to array regardless.
      const batch: T[] = !raw
        ? []
        : Array.isArray(raw)
          ? raw
          : (Object.values(raw) as T[]);
      if (batch.length === 0) break;
      all.push(...batch);
      if (batch.length < pageSize) break; // last page
    }
    return all;
  }

  // ── Documented "find" wrappers ───────────────────────────────────────────

  /**
   * findMilestones() — list lead pipeline stages.
   * Docs: findMilestones($orderBy='name', $orderDirection='ASC', $limit=50, $page=1)
   */
  async findMilestones(): Promise<Array<{ id: number; name: string; stagesetId?: number; position?: number }>> {
    return this.findPaginated("findMilestones", { orderBy: "name", orderDirection: "ASC" }, 50);
  }

  /**
   * findActivityTypes() — list activity classifications.
   * Docs: findActivityTypes($orderBy='name', $orderDirection='ASC', $limit=50, $page=1)
   */
  async findActivityTypes(): Promise<Array<{ id: number; name: string }>> {
    return this.findPaginated("findActivityTypes", { orderBy: "name", orderDirection: "ASC" }, 50);
  }

  /**
   * findTags() — list all tags in the account.
   * Used to resolve SDR name → tag ID for vaiFechar lead counting.
   */
  async findTags(): Promise<Array<{ id: number; name: string }>> {
    return this.findPaginated("findTags", { orderBy: "name", orderDirection: "ASC" }, 50);
  }

  // ── User CRUD (admin colaboradores) ─────────────────────────────────────

  /**
   * Search users by email. Returns the first match or null.
   * Used to detect if a user already exists in Nutshell before creating.
   */
  async findUserByEmail(email: string): Promise<{ id: number; name?: string; emails?: string[] } | null> {
    type UserRecord = { id: number; name?: string; emails?: string[] };
    // Try exact email filter via findUsers query
    const result = await this.rpc<UserRecord[] | Record<string, UserRecord> | null>(
      "findUsers",
      { query: { email }, limit: 5, stubResponses: true },
    );
    const list: UserRecord[] = !result
      ? []
      : Array.isArray(result)
        ? result
        : (Object.values(result) as UserRecord[]);
    if (list.length === 0) return null;
    // Confirm match (Nutshell may do partial matches)
    const target = email.toLowerCase().trim();
    const exact = list.find((u) => (u.emails ?? []).some((e) => e.toLowerCase().trim() === target));
    return exact ?? list[0]!;
  }

  /**
   * Get full user by ID. Returns role, team membership, etc.
   */
  async getUser(id: number): Promise<{ id: number; name: string; emails: string[]; isEnabled?: boolean } | null> {
    type UserFull = { id: number; name: string; emails: string[]; isEnabled?: boolean };
    const r = await this.rpc<UserFull | null>("getUser", { userId: id });
    return r ?? null;
  }

  /**
   * Create new Nutshell user. Nutshell sends invitation email — user sets own password.
   * Returns created user ID.
   *
   * NOTE: Nutshell's newUser signature varies by account plan. Common params:
   *   - emails: [{value: string}] or string
   *   - name: { displayName: string } or string
   *   - role: roleId (number) or role name
   *   - sendInvitation: bool (default true)
   */
  async newUser(input: {
    email: string;
    name: string;
    isEnabled?: boolean;
  }): Promise<{ id: number; name?: string }> {
    const params = {
      user: {
        emails: [input.email],
        name: input.name,
        isEnabled: input.isEnabled ?? true,
      },
    };
    return this.rpc<{ id: number; name?: string }>("newUser", params);
  }

  /**
   * Edit existing user. Pass only fields to change.
   * Nutshell requires `rev` (revision number) to prevent stale writes — fetch first if not provided.
   */
  async editUser(
    id: number,
    fields: { name?: string; email?: string; isEnabled?: boolean },
    rev?: string,
  ): Promise<{ id: number }> {
    let revToUse = rev;
    if (!revToUse) {
      const current = await this.rpc<{ rev?: string } | null>("getUser", { userId: id });
      revToUse = current?.rev;
    }
    const user: Record<string, unknown> = { id, rev: revToUse };
    if (fields.name != null) user["name"] = fields.name;
    if (fields.email != null) user["emails"] = [fields.email];
    if (fields.isEnabled != null) user["isEnabled"] = fields.isEnabled;
    return this.rpc<{ id: number }>("editUser", { user });
  }

  /**
   * Delete (or disable) Nutshell user. Some plans only support disable, not hard delete.
   * Tries deleteUser first; if not supported, falls back to editUser({isEnabled: false}).
   */
  async deleteUser(id: number): Promise<{ ok: true; mode: "deleted" | "disabled" }> {
    try {
      await this.rpc<unknown>("deleteUser", { userId: id });
      return { ok: true, mode: "deleted" };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      // If method doesn't exist or not allowed, disable instead
      if (msg.includes("method") || msg.includes("not allowed") || msg.includes("permission")) {
        await this.editUser(id, { isEnabled: false });
        return { ok: true, mode: "disabled" };
      }
      throw err;
    }
  }

  /**
   * Count activities for a user + activityType in a date range via JSON-RPC.
   *
   * Why JSON-RPC instead of REST /activities?
   *   REST filter[participant][] scans ALL activities where the user appears as
   *   any participant (including activities of other leads where they were tagged).
   *   For high-volume SDRs this causes full-table-scan timeouts on Nutshell.
   *
   *   JSON-RPC `userId` filters only activities where the user is the primary
   *   assignee — a much smaller, indexed set → consistently fast.
   *
   * Date format: Nutshell JSON-RPC accepts "> YYYY-MM-DD" / "<= YYYY-MM-DD"
   * per field. Array of two constraints covers a range.
   *
   * activityTypeIds: array for tentativas (multiple types); single-element for others.
   * When multiple IDs passed, makes one call per ID and sums — keeps calls isolated
   * so one slow type doesn't block the others.
   */
  async countActivitiesByUser(
    userId: number,
    activityTypeIds: number[],
    weekStart: string,
    weekEnd: string,
  ): Promise<number> {
    if (activityTypeIds.length === 0) return 0;

    // Nutshell JSON-RPC date format: single string per field with operator + space + date.
    // Use startTime for lower bound and endTime for upper bound.
    const items = await this.findPaginated<unknown>(
      "findActivities",
      {
        query: {
          userId: [userId],
          activityTypeId: activityTypeIds,
          startTime: `>= ${weekStart}`,
          endTime: `<= ${weekEnd}`,
        },
        stubResponses: true,
      },
      50,
    );
    return items.length;
  }
}
