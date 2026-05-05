import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { CreateMetaSchema, ListMetasQuerySchema, UpdateMetaSchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { MetasService } from "./metas.service";

@UseGuards(JwtAuthGuard)
@Controller("metas")
export class MetasController {
  constructor(private readonly metasService: MetasService) {}

  @Get()
  list(@Query() raw: Record<string, string>) {
    const parsed = ListMetasQuerySchema.safeParse(raw);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.metasService.list(parsed.data);
  }

  @Post()
  create(@Body() body: unknown) {
    const parsed = CreateMetaSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.metasService.create(parsed.data);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() body: unknown) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    const parsed = UpdateMetaSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.format());
    return this.metasService.update(id, parsed.data);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    if (!/^\d+$/.test(id)) throw new BadRequestException("id inválido");
    return this.metasService.remove(id);
  }
}
