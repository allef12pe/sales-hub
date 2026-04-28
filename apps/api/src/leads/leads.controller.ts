import {
  Controller,
  Get,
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
import { ListLeadsQuerySchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { LeadsService } from "./leads.service";

@ApiTags("leads")
@ApiCookieAuth("access_token")
@UseGuards(JwtAuthGuard)
@Controller("leads")
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  // ─── GET /api/leads ────────────────────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: "Lista leads com paginação e filtros" })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "pageSize", required: false, type: Number })
  @ApiQuery({ name: "search", required: false, type: String })
  @ApiQuery({ name: "statusId", required: false, type: String })
  @ApiQuery({ name: "etapaId", required: false, type: String })
  @ApiQuery({ name: "startDate", required: false, type: String })
  @ApiQuery({ name: "endDate", required: false, type: String })
  async findMany(@Query() rawQuery: Record<string, string>) {
    const result = ListLeadsQuerySchema.safeParse(rawQuery);

    if (!result.success) {
      throw new BadRequestException(result.error.flatten().fieldErrors);
    }

    return this.leadsService.findMany(result.data);
  }

  // ─── GET /api/leads/:leadNumber ────────────────────────────────────────────

  @Get(":leadNumber")
  @ApiOperation({ summary: "Retorna o detalhe de um lead pelo leadNumber" })
  async findOne(@Param("leadNumber") leadNumber: string) {
    if (!/^\d+$/.test(leadNumber)) {
      throw new BadRequestException("leadNumber deve ser um número inteiro");
    }

    return this.leadsService.findByLeadNumber(leadNumber);
  }
}
