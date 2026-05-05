import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { NutshellRpcService } from "./nutshell-rpc.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { NutshellRestService } from "./nutshell-rest.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { NutshellConstantsService } from "./nutshell-constants.service";

/**
 * Debug endpoints for Phase 1 verification of Nutshell integration.
 *
 * These let us probe both the JSON-RPC and REST APIs with arbitrary params
 * to confirm field names, date formats, response shapes, etc.
 *
 * Disabled when NODE_ENV === "production" unless DEBUG_NUTSHELL=1.
 */

const RpcCallBodySchema = z.object({
  method: z.string().min(1),
  params: z.record(z.unknown()).default({}),
});

@UseGuards(JwtAuthGuard)
@Controller("nutshell/debug")
export class NutshellDebugController {
  constructor(
    private readonly rpc: NutshellRpcService,
    private readonly rest: NutshellRestService,
    private readonly constants: NutshellConstantsService,
  ) {}

  private assertEnabled() {
    const isProd = process.env["NODE_ENV"] === "production";
    const debugEnabled = process.env["DEBUG_NUTSHELL"] === "1";
    if (isProd && !debugEnabled) {
      throw new ForbiddenException(
        "Nutshell debug endpoints disabled in production. Set DEBUG_NUTSHELL=1 to enable.",
      );
    }
  }

  // ── List all milestones with names + IDs ─────────────────────────────────

  @Get("milestones")
  async milestones() {
    this.assertEnabled();
    const list = await this.rpc.findMilestones();
    const canonicalLookup = await this.constants.getWeeklyMilestoneIds();
    return {
      total: list.length,
      list,
      canonicalLookup,
    };
  }

  // ── List all activity types with names + IDs ─────────────────────────────

  @Get("activity-types")
  async activityTypes() {
    this.assertEnabled();
    const list = await this.rpc.findActivityTypes();
    const resolved = await this.constants.getWeeklyActivityTypeIds();
    return { total: list.length, list, canonicalLookup: resolved };
  }

  // ── Generic RPC passthrough ──────────────────────────────────────────────

  /**
   * POST /api/nutshell/debug/rpc
   * Body: { method: "findActivities", params: { query: {...}, limit: 10, page: 1, ... } }
   *
   * Use this to probe arbitrary RPC methods during Phase 1 verification.
   */
  @Post("rpc")
  async rpcCall(@Body() body: unknown) {
    this.assertEnabled();
    const parsed = RpcCallBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const { method, params } = parsed.data;
    const result = await this.rpc.rpc<unknown>(method, params);
    return { method, params, result };
  }

  // ── Generic REST passthrough ─────────────────────────────────────────────

  /**
   * GET /api/nutshell/debug/rest?path=/leads&filter[milestoneId]=263&...
   *
   * Use this to probe REST endpoints during Phase 1 verification.
   */
  @Get("rest")
  async restCall(@Query() raw: Record<string, string>) {
    this.assertEnabled();
    const path = raw["path"];
    if (!path) {
      throw new BadRequestException("query param 'path' is required (e.g. 'path=/leads')");
    }
    // Forward all other query params directly
    const params: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (k !== "path") params[k] = v;
    }
    const result = await this.rest.get<unknown>(path, params);
    return { path, params, result };
  }
}
