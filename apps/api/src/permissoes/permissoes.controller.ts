import { Controller, Get, Put, Body, Query, UseGuards, HttpCode, HttpStatus } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { PermissoesService } from "./permissoes.service";
import { BatchPermissoesSchema } from "@sales-hub/contracts";

@UseGuards(JwtAuthGuard)
@Controller("api/permissoes")
export class PermissoesController {
  constructor(private readonly permissoesService: PermissoesService) {}

  // GET /api/permissoes?tipo=lead.criar
  @Get()
  async listByTipo(@Query("tipo") tipo: string) {
    if (!tipo) {
      return { data: [] };
    }
    return this.permissoesService.listByTipo(tipo);
  }

  // GET /api/permissoes/segmentos
  @Get("segmentos")
  async listSegmentos() {
    return this.permissoesService.listSegmentos();
  }

  // PUT /api/permissoes (batch upsert + delete)
  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  async batch(@Body() body: unknown) {
    const parsed = BatchPermissoesSchema.safeParse(body);
    if (!parsed.success) {
      return { statusCode: 400, message: "Payload inválido", errors: parsed.error.issues };
    }
    await this.permissoesService.batch(parsed.data);
  }
}
