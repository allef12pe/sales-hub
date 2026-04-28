import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ListUsuariosQuerySchema } from "@sales-hub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { UsuariosService } from "./usuarios.service";

@UseGuards(JwtAuthGuard)
@Controller("usuarios")
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get()
  findAll(@Query() raw: Record<string, string>) {
    const parsed = ListUsuariosQuerySchema.safeParse(raw);
    return this.usuariosService.findAll(parsed.success ? parsed.data : {});
  }

  @Get("times")
  findTimes() {
    return this.usuariosService.findTimes();
  }

  @Get("funcoes")
  findFuncoes() {
    return this.usuariosService.findFuncoes();
  }
}
