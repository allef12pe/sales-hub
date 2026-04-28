import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from "@nestjs/common";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { SegmentosService } from "./segmentos.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { UpsertSegmentoSchema } from "@sales-hub/contracts";

@UseGuards(JwtAuthGuard)
@Controller("api/segmentos")
export class SegmentosController {
  constructor(private readonly segmentosService: SegmentosService) {}

  @Get()
  list() {
    return this.segmentosService.list();
  }

  @Get("atributos")
  listAtributos(@Query("tipo") tipo = "lead") {
    return this.segmentosService.listAtributos(tipo);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.segmentosService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() body: unknown) {
    const dto = UpsertSegmentoSchema.parse(body);
    return this.segmentosService.create(dto);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() body: unknown) {
    const dto = UpsertSegmentoSchema.parse(body);
    return this.segmentosService.update(id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param("id") id: string) {
    return this.segmentosService.remove(id);
  }
}
