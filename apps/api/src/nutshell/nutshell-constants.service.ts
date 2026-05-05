import { Injectable, Logger } from "@nestjs/common";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { NutshellRpcService } from "./nutshell-rpc.service";

/**
 * Resolves Nutshell milestone & activity type IDs by name.
 *
 * Replaces hardcoded magic numbers with name-based lookups.
 * Caches the maps for 1 hour.
 *
 * IMPORTANT: Nutshell milestone/activity names contain emojis and extra text
 * (e.g., "🟡 Sem Resposta 📵"). Lookups use case-insensitive substring search.
 * Search terms are chosen to be specific enough to avoid ambiguity:
 *   - LIXEIRA uses "🟡 lixeira"   → matches "🟡 Lixeira 🗑"   (id:315), NOT "LIXEIRA" (id:1055)
 *   - VAI_AGENDAR uses "🟡 vai agendar" → matches "🟡 Vai agendar! ♨️" (id:879), NOT "Vai agendar" (id:1075)
 *
 * Tentativas are resolved as any active (non-retired) 📞-prefixed activity type.
 * Currently matches: 351 (Caixa postal), 355 (Pediu p/ ligar depois), 359 (Ligação completa).
 */
@Injectable()
export class NutshellConstantsService {
  private readonly logger = new Logger(NutshellConstantsService.name);

  private readonly TTL_MS = 60 * 60 * 1000; // 1 hour

  // Cached maps: name (lowercased) → id
  private milestoneCache: { map: Map<string, number>; expiresAt: number } | null = null;
  private activityTypeCache: { map: Map<string, number>; expiresAt: number } | null = null;
  private tagCache: { map: Map<string, number>; expiresAt: number } | null = null;

  /**
   * Canonical search terms (case-insensitive substring) for weekly metrics.
   * Must be specific enough to avoid ambiguity across multiple Nutshell milestones.
   */
  static readonly MILESTONE_SEARCH = {
    // All SDR pipeline stages use "🟡" prefix (stagesetId:15).
    // Terms include the emoji to avoid matching identically-named stages in other pipelines.
    SEM_RESPOSTA: "🟡 sem resposta",   // → "🟡 Sem Resposta 📵" (id:263, stagesetId:15)
    LIXEIRA: "🟡 lixeira",             // → "🟡 Lixeira 🗑" (id:315) — avoids "LIXEIRA" (id:1055)
    REPESCAGEM: "🟡 repescagem",       // → "🟡 Repescagem ♻️" (id:271) — avoids "⚪️ Repescagem" (id:655)
    VAI_AGENDAR: "🟡 vai agendar",     // → "🟡 Vai agendar! ♨️" (id:879) — avoids "Vai agendar" (id:1075)
    VAI_FECHAR: "vai fechar",          // → "⚫️🟢 Vai fechar 🔥" (id:311) — only one match
  } as const;

  /** Legacy alias kept for debug controller compatibility. */
  static readonly MILESTONE_NAMES = NutshellConstantsService.MILESTONE_SEARCH;

  constructor(private readonly rpc: NutshellRpcService) {}

  // ── Internal lookup ──────────────────────────────────────────────────────

  /**
   * Returns the first ID whose lowercased name contains `term` (case-insensitive).
   * Returns null if nothing matches.
   */
  private substrLookup(map: Map<string, number>, term: string): number | null {
    const needle = term.toLowerCase();
    // Prefer exact match
    if (map.has(needle)) return map.get(needle)!;
    // Fall back to substring
    for (const [k, id] of map.entries()) {
      if (k.includes(needle)) return id;
    }
    return null;
  }

  // ── Milestone resolution ─────────────────────────────────────────────────

  async getMilestonesMap(): Promise<Map<string, number>> {
    if (this.milestoneCache && this.milestoneCache.expiresAt > Date.now()) {
      return this.milestoneCache.map;
    }
    const list = await this.rpc.findMilestones();
    const map = new Map<string, number>();
    for (const m of list) {
      if (m.name) map.set(m.name.toLowerCase().trim(), m.id);
    }
    this.milestoneCache = { map, expiresAt: Date.now() + this.TTL_MS };
    this.logger.log(`Loaded ${map.size} Nutshell milestones`);
    return map;
  }

  /**
   * Returns IDs for the 5 canonical weekly-metric milestones.
   * Returns null for any milestone not found in Nutshell.
   */
  async getWeeklyMilestoneIds(): Promise<{
    semResposta: number | null;
    lixeira: number | null;
    repescagem: number | null;
    vaiAgendar: number | null;
    vaiFechar: number | null;
  }> {
    const map = await this.getMilestonesMap();
    const s = NutshellConstantsService.MILESTONE_SEARCH;
    return {
      semResposta: this.substrLookup(map, s.SEM_RESPOSTA),
      lixeira: this.substrLookup(map, s.LIXEIRA),
      repescagem: this.substrLookup(map, s.REPESCAGEM),
      vaiAgendar: this.substrLookup(map, s.VAI_AGENDAR),
      vaiFechar: this.substrLookup(map, s.VAI_FECHAR),
    };
  }

  // ── Activity type resolution ─────────────────────────────────────────────

  async getActivityTypesMap(): Promise<Map<string, number>> {
    if (this.activityTypeCache && this.activityTypeCache.expiresAt > Date.now()) {
      return this.activityTypeCache.map;
    }
    const list = await this.rpc.findActivityTypes();
    const map = new Map<string, number>();
    for (const a of list) {
      if (a.name) map.set(a.name.toLowerCase().trim(), a.id);
    }
    this.activityTypeCache = { map, expiresAt: Date.now() + this.TTL_MS };
    this.logger.log(`Loaded ${map.size} Nutshell activity types`);
    return map;
  }

  /**
   * Returns IDs for the canonical weekly activity types.
   *
   * - newLead: single ID matching "new lead" substring → "[SDR] 🟡 NEW LEAD!" (id:87)
   * - tentativas: all active 📞-prefixed call types (not retired "aposentado")
   *   Currently: 351 (Caixa postal), 355 (Pediu p/ ligar depois), 359 (Ligação completa)
   */
  async getWeeklyActivityTypeIds(): Promise<{
    newLead: number | null;
    tentativas: number[];
    reuniaoAgendada: number | null;
    reuniaoRealizada: number | null;
    noShow: number | null;
  }> {
    const map = await this.getActivityTypesMap();
    const newLead = this.substrLookup(map, "new lead");
    // "[SDR] 🟡 Reunião Agendada" (id:295)
    const reuniaoAgendada = this.substrLookup(map, "reunião agendada");
    // "[CLOSER] ⚫️ RR = Reunião Realizada ⭐" (id:347)
    const reuniaoRealizada = this.substrLookup(map, "reunião realizada");
    // "[SDR] 🟡 No-show" (id:155) — Nutshell counts this directly, NOT RA - RR.
    const noShow = this.substrLookup(map, "no-show");

    const tentativas: number[] = [];
    for (const [name, id] of map.entries()) {
      // Active (non-retired) call types: start with 📞 emoji, not marked as aposentado
      if (name.startsWith("📞") && !name.includes("aposentado")) {
        tentativas.push(id);
      }
    }

    this.logger.log(
      `[ActivityTypeIds] newLead=${newLead} reuniaoAgendada=${reuniaoAgendada} reuniaoRealizada=${reuniaoRealizada} noShow=${noShow} tentativas=[${tentativas.join(",")}]`,
    );
    return { newLead, tentativas, reuniaoAgendada, reuniaoRealizada, noShow };
  }

  // ── Tag resolution ───────────────────────────────────────────────────────

  /**
   * Loads all Nutshell tags into a name→id map (1h cache).
   * Used for vaiFechar: SDR is identified by a Tag after lead ownership transfers to Closer.
   */
  async getTagsMap(): Promise<Map<string, number>> {
    if (this.tagCache && this.tagCache.expiresAt > Date.now()) {
      return this.tagCache.map;
    }
    try {
      const list = await this.rpc.findTags();
      const map = new Map<string, number>();
      for (const t of list) {
        if (t.name) map.set(t.name.toLowerCase().trim(), t.id);
      }
      this.tagCache = { map, expiresAt: Date.now() + this.TTL_MS };
      this.logger.log(`Loaded ${map.size} Nutshell tags`);
      return map;
    } catch (err) {
      // findTags unavailable — vaiFechar will return 0; other metrics unaffected.
      // Cache empty map for 5 min to avoid hammering the API on every SDR.
      this.logger.warn(
        `findTags failed (vaiFechar will be 0): ${err instanceof Error ? err.message : String(err)}`,
      );
      const empty = new Map<string, number>();
      this.tagCache = { map: empty, expiresAt: Date.now() + 5 * 60 * 1000 };
      return empty;
    }
  }

  /**
   * Resolves a Nutshell tag ID by SDR name (trim + case-insensitive substring match).
   * Returns null if no matching tag found.
   */
  async getTagIdByName(name: string): Promise<number | null> {
    const map = await this.getTagsMap();
    return this.substrLookup(map, name.toLowerCase().trim());
  }

  // ── Cache invalidation ───────────────────────────────────────────────────

  invalidate(): void {
    this.milestoneCache = null;
    this.activityTypeCache = null;
    this.tagCache = null;
  }
}
