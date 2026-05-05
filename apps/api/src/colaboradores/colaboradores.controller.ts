import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { CreateColaboradorSchema, ImportColaboradorSchema, UpdateColaboradorSchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { ColaboradoresService } from "./colaboradores.service";

@UseGuards(JwtAuthGuard)
@Controller("colaboradores")
export class ColaboradoresController {
  constructor(private readonly colaboradoresService: ColaboradoresService) {}

  @Get()
  list() {
    return this.colaboradoresService.list();
  }

  @Get("nutshell-lookup")
  lookupNutshell(@Query("email") email: string) {
    if (!email) throw new BadRequestException("email é obrigatório");
    return this.colaboradoresService.lookupNutshell(email);
  }

  @Post()
  create(@Body() body: unknown) {
    const parsed = CreateColaboradorSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.colaboradoresService.create(parsed.data);
  }

  @Post("importar")
  importFromNutshell(@Body() body: unknown) {
    const parsed = ImportColaboradorSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.colaboradoresService.importFromNutshell(parsed.data);
  }

  @Post(":id/exportar")
  exportToNutshell(@Param("id") id: string) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    return this.colaboradoresService.exportToNutshell(id);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() body: unknown) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    const parsed = UpdateColaboradorSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.colaboradoresService.update(id, parsed.data);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    return this.colaboradoresService.remove(id);
  }
}
