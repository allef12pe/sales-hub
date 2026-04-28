import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { FunilService } from "./funil.service";
import { UpsertLeadStatusSchema, UpsertReuniaoStatusSchema, UpsertWonStatusSchema, ReorderSchema } from "@sales-hub/contracts";

@UseGuards(JwtAuthGuard)
@Controller("api/funil")
export class FunilController {
  constructor(private readonly funil: FunilService) {}

  // ── Lead statuses ──────────────────────────────────────────────────────────

  @Get("lead-statuses")
  listLeadStatuses() {
    return this.funil.listLeadStatuses();
  }

  @Post("lead-statuses")
  async createLeadStatus(@Body() body: unknown) {
    const parsed = UpsertLeadStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.funil.createLeadStatus(parsed.data.nome, parsed.data.descricao);
  }

  @Put("lead-statuses/reorder")
  async reorderLeadStatuses(@Body() body: unknown) {
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    await this.funil.reorderLeadStatuses(parsed.data.ids);
    return { success: true };
  }

  @Put("lead-statuses/:id")
  async updateLeadStatus(@Param("id") id: string, @Body() body: unknown) {
    const parsed = UpsertLeadStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.funil.updateLeadStatus(id, parsed.data.nome, parsed.data.descricao);
  }

  @Delete("lead-statuses/:id")
  async deleteLeadStatus(@Param("id") id: string) {
    await this.funil.deleteLeadStatus(id);
    return { success: true };
  }

  // ── Reuniao statuses ───────────────────────────────────────────────────────

  @Get("reuniao-statuses")
  listReuniaoStatuses() {
    return this.funil.listReuniaoStatuses();
  }

  @Post("reuniao-statuses")
  async createReuniaoStatus(@Body() body: unknown) {
    const parsed = UpsertReuniaoStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.funil.createReuniaoStatus(parsed.data.label);
  }

  @Put("reuniao-statuses/reorder")
  async reorderReuniaoStatuses(@Body() body: unknown) {
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    await this.funil.reorderReuniaoStatuses(parsed.data.ids);
    return { success: true };
  }

  @Put("reuniao-statuses/:id")
  async updateReuniaoStatus(@Param("id") id: string, @Body() body: unknown) {
    const parsed = UpsertReuniaoStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.funil.updateReuniaoStatus(id, parsed.data.label);
  }

  @Delete("reuniao-statuses/:id")
  async deleteReuniaoStatus(@Param("id") id: string) {
    await this.funil.deleteReuniaoStatus(id);
    return { success: true };
  }

  // ── Won statuses ───────────────────────────────────────────────────────────

  @Get("won-statuses")
  listWonStatuses() {
    return this.funil.listWonStatuses();
  }

  @Post("won-statuses")
  async createWonStatus(@Body() body: unknown) {
    const parsed = UpsertWonStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.funil.createWonStatus(parsed.data.nome);
  }

  @Put("won-statuses/reorder")
  async reorderWonStatuses(@Body() body: unknown) {
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    await this.funil.reorderWonStatuses(parsed.data.ids);
    return { success: true };
  }

  @Put("won-statuses/:id")
  async updateWonStatus(@Param("id") id: string, @Body() body: unknown) {
    const parsed = UpsertWonStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.funil.updateWonStatus(id, parsed.data.nome);
  }

  @Delete("won-statuses/:id")
  async deleteWonStatus(@Param("id") id: string) {
    await this.funil.deleteWonStatus(id);
    return { success: true };
  }
}
