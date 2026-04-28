import {
  Controller,
  Get,
  Patch,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import { ListReunioesQuerySchema, UpdateReuniaoSchema, ReuniaoFeedbackBodySchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { ReunioesService } from "./reunioes.service";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { ReuniaoRealizadaService } from "./reuniao-realizada.service";

@ApiTags("reunioes")
@ApiCookieAuth("access_token")
@UseGuards(JwtAuthGuard)
@Controller("reunioes")
export class ReunioesController {
  constructor(
    private readonly reunioesService: ReunioesService,
    private readonly reuniaoRealizadaService: ReuniaoRealizadaService,
  ) {}

  // ─── GET /api/reunioes ─────────────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: "Lista reuniões com paginação e filtros" })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "pageSize", required: false, type: Number })
  @ApiQuery({ name: "search", required: false, type: String })
  @ApiQuery({ name: "statusId", required: false, type: String })
  @ApiQuery({ name: "startDate", required: false, type: String })
  @ApiQuery({ name: "endDate", required: false, type: String })
  @ApiQuery({ name: "closerId", required: false, type: String })
  @ApiQuery({ name: "sdrId", required: false, type: String })
  @ApiQuery({ name: "source", required: false, type: String })
  async findMany(@Query() rawQuery: Record<string, string>) {
    const result = ListReunioesQuerySchema.safeParse(rawQuery);

    if (!result.success) {
      throw new BadRequestException(result.error.flatten().fieldErrors);
    }

    return this.reunioesService.findMany(result.data);
  }

  // ─── GET /api/reunioes/realizada/pendentes ────────────────────────────────
  // MUST be declared before /:id to avoid route conflict

  @Get("realizada/pendentes")
  @ApiOperation({ summary: "Lista reuniões realizadas aguardando feedback de perfil" })
  async findPendentes() {
    return this.reuniaoRealizadaService.findPendentes();
  }

  // ─── GET /api/reunioes/:id/feedback ───────────────────────────────────────

  @Get(":id/feedback")
  @ApiOperation({ summary: "Busca perfil do lead + dados da reunião para feedback" })
  async findFeedback(@Param("id") id: string) {
    if (!/^\d+$/.test(id)) {
      throw new BadRequestException("id deve ser um número inteiro");
    }
    return this.reuniaoRealizadaService.findFeedback(id);
  }

  // ─── PUT /api/reunioes/:id/feedback ───────────────────────────────────────

  @Put(":id/feedback")
  @ApiOperation({ summary: "Salva perfil do lead + observações da reunião (upsert)" })
  async saveFeedback(@Param("id") id: string, @Body() body: unknown) {
    if (!/^\d+$/.test(id)) {
      throw new BadRequestException("id deve ser um número inteiro");
    }
    const result = ReuniaoFeedbackBodySchema.safeParse(body);
    if (!result.success) {
      throw new BadRequestException(result.error.flatten().fieldErrors);
    }
    return this.reuniaoRealizadaService.saveFeedback(id, result.data);
  }

  // ─── GET /api/reunioes/:id ─────────────────────────────────────────────

  @Get(":id")
  @ApiOperation({ summary: "Retorna o detalhe de uma reunião pelo ID" })
  async findOne(@Param("id") id: string) {
    if (!/^\d+$/.test(id)) {
      throw new BadRequestException("id deve ser um número inteiro");
    }

    return this.reunioesService.findById(id);
  }

  // ─── PATCH /api/reunioes/:id ───────────────────────────────────────────

  @Patch(":id")
  @ApiOperation({ summary: "Atualiza resultado/status de uma reunião" })
  async update(@Param("id") id: string, @Body() body: unknown) {
    if (!/^\d+$/.test(id)) {
      throw new BadRequestException("id deve ser um número inteiro");
    }

    const result = UpdateReuniaoSchema.safeParse(body);
    if (!result.success) {
      throw new BadRequestException(result.error.flatten().fieldErrors);
    }

    return this.reunioesService.updateById(id, result.data);
  }
}
