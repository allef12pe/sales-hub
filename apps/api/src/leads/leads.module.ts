import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LeadsController } from "./leads.controller";
import { LeadsService } from "./leads.service";

@Module({
  imports: [AuthModule], // expõe JwtAuthGuard
  controllers: [LeadsController],
  providers: [LeadsService],
})
export class LeadsModule {}
