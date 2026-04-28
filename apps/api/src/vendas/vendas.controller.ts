import { Controller, Get, Param, Query, UseGuards, BadRequestException } from "@nestjs/common";
import { ListVendasQuerySchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { VendasService } from "./vendas.service";

@UseGuards(JwtAuthGuard)
@Controller("vendas")
export class VendasController {
  constructor(private readonly vendasService: VendasService) {}

  @Get()
  findMany(@Query() raw: Record<string, string>) {
    const parsed = ListVendasQuerySchema.safeParse(raw);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.vendasService.findMany(parsed.data);
  }

  @Get(":id")
  findById(@Param("id") id: string) {
    if (!/^\d+$/.test(id)) {
      throw new BadRequestException("ID inválido");
    }
    return this.vendasService.findById(id);
  }
}
