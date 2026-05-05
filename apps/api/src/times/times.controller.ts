import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { z } from "zod";
import { CreateTimeSchema, UpdateTimeSchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { TimesService } from "./times.service";

const AssignUsuariosBodySchema = z.object({
  usuarioIds: z.array(z.string().regex(/^\d+$/)).min(1),
});

@UseGuards(JwtAuthGuard)
@Controller("times")
export class TimesController {
  constructor(private readonly timesService: TimesService) {}

  @Get()
  list() {
    return this.timesService.list();
  }

  @Post()
  create(@Body() body: unknown) {
    const parsed = CreateTimeSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.timesService.create(parsed.data);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() body: unknown) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    const parsed = UpdateTimeSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.timesService.update(id, parsed.data);
  }

  @Get(":id/membros")
  listMembros(@Param("id") id: string) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    return this.timesService.listMembros(id);
  }

  @Post(":id/membros")
  assignUsuarios(@Param("id") id: string, @Body() body: unknown) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    const parsed = AssignUsuariosBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.timesService.assignUsuarios(id, parsed.data.usuarioIds);
  }

  @Post(":id/membros/remove")
  removeMembros(@Param("id") id: string, @Body() body: unknown) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    const parsed = AssignUsuariosBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.timesService.removeUsuariosFromTime(id, parsed.data.usuarioIds);
  }

  @Delete(":id")
  remove(@Param("id") id: string, @Query("force") force?: string) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    return this.timesService.remove(id, { force: force === "true" });
  }
}
