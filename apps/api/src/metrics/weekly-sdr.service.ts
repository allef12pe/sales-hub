import { Injectable, Logger } from "@nestjs/common";
import type { WeeklySdrDashboard } from "@sales-hub/contracts";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PrismaService } from "../prisma/prisma.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { NutshellRpcService } from "../nutshell/nutshell-rpc.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { NutshellRestService } from "../nutshell/nutshell-rest.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { NutshellConstantsService } from "../nutshell/nutshell-constants.service";

// ── Types ──────────────────────────────────────────────────────────────────

interface SdrCountRow {
  sdr_id: bigint | null;
  cnt: bigint;
}

interface NutshellBucket {
  newLead: number;
  tentativas: number;
  semResposta: number;
  lixeira: number;
  repescagem: number;
  vaiAgendar: number;
  vaiFechar: number;
  reuniaoAgendada: number;
  reuniaoRealizada: number;
  noShow: number;
}

const emptyBucket = (): NutshellBucket => ({
  newLead: 0,
  tentativas: 0,
  semResposta: 0,
  lixeira: 0,
  repescagem: 0,
  vaiAgendar: 0,
  vaiFechar: 0,
  reuniaoAgendada: 0,
  reuniaoRealizada: 0,
  noShow: 0,
});

// ── Per-SDR Nutshell metrics ───────────────────────────────────────────────

async function fetchSdrNutshellMetrics(
  rpc: NutshellRpcService,
  rest: NutshellRestService,
  constants: NutshellConstantsService,
  sdrNutshellId: number,
  sdrName: string,
  weekStart: string,
  weekEnd: string,
): Promise<{ bucket: NutshellBucket; fieldErrors: Record<string, string> }> {
  const bucket = emptyBucket();
  const fieldErrors: Record<string, string> = {};

  // Resolve IDs (cached after first call)
  const [milestoneIds, activityTypeIds] = await Promise.all([
    constants.getWeeklyMilestoneIds(),
    constants.getWeeklyActivityTypeIds(),
  ]);

  // ── 1. Activities via REST filter[participant][] ──────────────────────────
  // 4 INDEPENDENT count calls — failure of one metric captures error per-field
  // and returns 0 only for that metric, never breaks the entire row.
  const safeCount = async (p: Promise<number>, label: string): Promise<number> => {
    try {
      return await p;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      // eslint-disable-next-line no-console -- per-metric warning
      console.warn(`[WeeklySdr] Nutshell ${label} failed for SDR ${sdrNutshellId}: ${msg}`);
      fieldErrors[label] = msg;
      return 0;
    }
  };

  // Activities via JSON-RPC findActivities (userId filter) — faster than REST
  // filter[participant][] which scans all activities where user appears as any
  // participant, causing timeouts for high-volume SDRs.
  const [newLead, tentativas, reuniaoAgendada, reuniaoRealizada, noShow] = await Promise.all([
    activityTypeIds.newLead != null
      ? safeCount(
          rpc.countActivitiesByUser(sdrNutshellId, [activityTypeIds.newLead], weekStart, weekEnd),
          "newLead",
        )
      : Promise.resolve(0),
    activityTypeIds.tentativas.length > 0
      ? safeCount(
          rpc.countActivitiesByUser(sdrNutshellId, activityTypeIds.tentativas, weekStart, weekEnd),
          "tentativas",
        )
      : Promise.resolve(0),
    activityTypeIds.reuniaoAgendada != null
      ? safeCount(
          rpc.countActivitiesByUser(sdrNutshellId, [activityTypeIds.reuniaoAgendada], weekStart, weekEnd),
          "reuniaoAgendada",
        )
      : Promise.resolve(0),
    activityTypeIds.reuniaoRealizada != null
      ? safeCount(
          rpc.countActivitiesByUser(sdrNutshellId, [activityTypeIds.reuniaoRealizada], weekStart, weekEnd),
          "reuniaoRealizada",
        )
      : Promise.resolve(0),
    activityTypeIds.noShow != null
      ? safeCount(
          rpc.countActivitiesByUser(sdrNutshellId, [activityTypeIds.noShow], weekStart, weekEnd),
          "noShow",
        )
      : Promise.resolve(0),
  ]);
  bucket.newLead = newLead;
  bucket.tentativas = tentativas;
  bucket.reuniaoAgendada = reuniaoAgendada;
  bucket.reuniaoRealizada = reuniaoRealizada;
  bucket.noShow = noShow;

  // ── 2a. Milestone counts via REST (owner-filtered, createdTime-bounded) ──
  // Independent + per-metric catch — same rationale as activities.
  const range = { weekStart, weekEnd };
  const [semResposta, lixeira, repescagem, vaiAgendar] = await Promise.all([
    milestoneIds.semResposta != null
      ? safeCount(rest.countLeadsInMilestone(milestoneIds.semResposta, sdrNutshellId, range), "semResposta")
      : Promise.resolve(0),
    milestoneIds.lixeira != null
      ? safeCount(rest.countLeadsInMilestone(milestoneIds.lixeira, sdrNutshellId, range), "lixeira")
      : Promise.resolve(0),
    milestoneIds.repescagem != null
      ? safeCount(rest.countLeadsInMilestone(milestoneIds.repescagem, sdrNutshellId, range), "repescagem")
      : Promise.resolve(0),
    milestoneIds.vaiAgendar != null
      ? safeCount(rest.countLeadsInMilestone(milestoneIds.vaiAgendar, sdrNutshellId, range), "vaiAgendar")
      : Promise.resolve(0),
  ]);

  bucket.semResposta = semResposta;
  bucket.lixeira = lixeira;
  bucket.repescagem = repescagem;
  bucket.vaiAgendar = vaiAgendar;

  // ── 2b. vaiFechar — tag-based snapshot (owner is Closer after handoff; SDR = Tag) ──
  // No createdTime filter: vaiFechar is a pipeline snapshot — leads may be from any week.
  // Isolated try-catch: tag lookup failure must NOT wipe out the other metrics above.
  if (milestoneIds.vaiFechar != null) {
    try {
      const tagId = await constants.getTagIdByName(sdrName);
      if (tagId != null) {
        bucket.vaiFechar = await rest.countLeadsInMilestoneByTag(milestoneIds.vaiFechar, tagId);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      // eslint-disable-next-line no-console -- isolated metric
      console.warn(`[WeeklySdr] vaiFechar failed for SDR ${sdrNutshellId}: ${msg}`);
      fieldErrors["vaiFechar"] = msg;
    }
  }

  return { bucket, fieldErrors };
}

// ── Bounded concurrency ────────────────────────────────────────────────────

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: Array<R | undefined> = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (true) {
        const idx = i++;
        if (idx >= items.length) return;
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        results[idx] = await fn(items[idx]!);
      }
    }),
  );
  return results as R[];
}

// ── Service ────────────────────────────────────────────────────────────────

@Injectable()
export class WeeklySdrService {
  private readonly logger = new Logger(WeeklySdrService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly nutshellRpc: NutshellRpcService,
    private readonly nutshellRest: NutshellRestService,
    private readonly nutshellConstants: NutshellConstantsService,
  ) {}

  async weeklyMetrics(
    weekStart: string,
    weekEnd: string,
    sdrIds?: string[],
  ): Promise<WeeklySdrDashboard> {
    // 1. Get all active SDRs (optionally filtered by sdrIds)
    const idFilter =
      sdrIds && sdrIds.length > 0
        ? { id: { in: sdrIds.map((s) => BigInt(s)) } }
        : {};
    const sdrs = await this.prisma.usuario.findMany({
      where: {
        ativo: true,
        deletado: false,
        role: { nome: { equals: "SDR", mode: "insensitive" } },
        ...idFilter,
      },
      select: { id: true, nome: true, nutshellId: true },
      orderBy: { nome: "asc" },
    });

    if (sdrs.length === 0) return [];

    // 2. Analytics from Prisma (wons — sdr_id = nutshellId)
    // RA + RR agora vêm de Nutshell activities (types 295 / 347) — ver fetchSdrNutshellMetrics.
    const wonRows = await this.prisma.$queryRaw<SdrCountRow[]>`
      SELECT sdr_id, count(*)::bigint AS cnt
      FROM analytics.wons
      WHERE deletado IS NOT TRUE
        AND data_won IS NOT NULL
        AND (data_won AT TIME ZONE 'America/Sao_Paulo')::date
            BETWEEN ${weekStart}::date AND ${weekEnd}::date
      GROUP BY sdr_id
    `;

    // Index wonRows by nutshellId (wons.sdr_id = nutshell user id)
    const validNutshellIds = new Set(
      sdrs.map((s) => s.nutshellId?.toString()).filter((v): v is string => v != null),
    );
    const wonMap = new Map<string, number>();

    for (const r of wonRows) {
      if (r.sdr_id == null) continue;
      const key = r.sdr_id.toString();
      if (validNutshellIds.has(key)) wonMap.set(key, Number(r.cnt));
    }

    // 3. Nutshell metrics (graceful zero-fallback if env vars missing)
    const nutshellByNutId = new Map<number, NutshellBucket>();
    const errorByNutId = new Map<number, string>();
    const fieldErrorsByNutId = new Map<number, Record<string, string>>();
    const NUTSHELL_API_KEY = process.env["NUTSHELL_API_KEY"];
    const NUTSHELL_USER_EMAIL = process.env["NUTSHELL_USER_EMAIL"];

    if (NUTSHELL_API_KEY && NUTSHELL_USER_EMAIL) {
      const sdrsWithNut = sdrs.filter((s) => s.nutshellId != null);
      try {
        type Outcome = { bucket: NutshellBucket; fieldErrors: Record<string, string>; error: string | null };
        // Concurrency 2 (down from 3) — Nutshell throttles bursts of requests
        // for high-volume participants. 2 keeps total wall-time reasonable
        // while avoiding the rate-limit slow path.
        const outcomes = await mapWithConcurrency<typeof sdrsWithNut[number], Outcome>(
          sdrsWithNut,
          2,
          async (s) => {
            const t0 = Date.now();
            this.logger.log(`[WeeklySdr] START ${s.nome} (nutshellId=${s.nutshellId})`);
            try {
              const { bucket, fieldErrors } = await fetchSdrNutshellMetrics(
                this.nutshellRpc,
                this.nutshellRest,
                this.nutshellConstants,
                Number(s.nutshellId),
                (s.nome ?? "").trim(),
                weekStart,
                weekEnd,
              );
              this.logger.log(`[WeeklySdr] DONE  ${s.nome} in ${Date.now() - t0}ms${Object.keys(fieldErrors).length > 0 ? ` (field errors: ${Object.keys(fieldErrors).join(", ")})` : ""}`);
              return { bucket, fieldErrors, error: null };
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : String(err);
              this.logger.warn(`[WeeklySdr] ERROR ${s.nome} in ${Date.now() - t0}ms — ${msg}`);
              return { bucket: emptyBucket(), fieldErrors: {}, error: msg };
            }
          },
        );
        sdrsWithNut.forEach((s, i) => {
          const o = outcomes[i];
          if (o == null || s.nutshellId == null) return;
          nutshellByNutId.set(Number(s.nutshellId), o.bucket);
          if (o.error != null) errorByNutId.set(Number(s.nutshellId), o.error);
          if (Object.keys(o.fieldErrors).length > 0)
            fieldErrorsByNutId.set(Number(s.nutshellId), o.fieldErrors);
        });
      } catch (err) {
        this.logger.warn(
          `Nutshell integration unavailable: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    // 4. Combine and return
    return sdrs.map((s) => {
      const id = s.id.toString();
      const nut =
        s.nutshellId != null
          ? (nutshellByNutId.get(Number(s.nutshellId)) ?? emptyBucket())
          : emptyBucket();
      const nutId = s.nutshellId != null ? Number(s.nutshellId) : null;
      const error = nutId != null ? (errorByNutId.get(nutId) ?? null) : null;
      const fieldErrors = nutId != null ? (fieldErrorsByNutId.get(nutId) ?? undefined) : undefined;
      return {
        sdrId: id,
        nome: s.nome ?? s.id.toString(),
        newLeads: nut.newLead,
        tentativas: nut.tentativas,
        semResposta: nut.semResposta,
        lixeira: nut.lixeira,
        repescagem: nut.repescagem,
        vaiAgendar: nut.vaiAgendar,
        ra: nut.reuniaoAgendada,
        rr: nut.reuniaoRealizada,
        noShow: nut.noShow,
        vaiFechar: nut.vaiFechar,
        won: wonMap.get(s.nutshellId?.toString() ?? "") ?? 0,
        error,
        fieldErrors,
      };
    });
  }
}
