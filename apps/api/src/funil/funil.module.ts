import { Module } from "@nestjs/common";
import { FunilService } from "./funil.service";
import { FunilController } from "./funil.controller";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  providers: [FunilService],
  controllers: [FunilController],
})
export class FunilModule {}
