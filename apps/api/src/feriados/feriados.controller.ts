import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { CreateFeriadoSchema, ListFeriadosQuerySchema, UpdateFeriadoSchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { FeriadosService } from "./feriados.service";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

@UseGuards(JwtAuthGuard)
@Controller("feriados")
export class FeriadosController {
  constructor(private readonly feriadosService: FeriadosService) {}

  @Get()
  list(@Query() raw: Record<string, string>) {
    const parsed = ListFeriadosQuerySchema.safeParse(raw);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.feriadosService.list(parsed.data);
  }

  @Post()
  create(@Body() body: unknown) {
    const parsed = CreateFeriadoSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.feriadosService.create(parsed.data);
  }

  @Put(":data")
  update(@Param("data") data: string, @Body() body: unknown) {
    if (!DATE_RE.test(data)) throw new BadRequestException("data inválida (use YYYY-MM-DD)");
    const parsed = UpdateFeriadoSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.feriadosService.update(data, parsed.data);
  }

  @Delete(":data")
  remove(@Param("data") data: string) {
    if (!DATE_RE.test(data)) throw new BadRequestException("data inválida (use YYYY-MM-DD)");
    return this.feriadosService.remove(data);
  }
}
