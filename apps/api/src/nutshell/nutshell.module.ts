import { Module } from "@nestjs/common";
import { NutshellRpcService } from "./nutshell-rpc.service";
import { NutshellRestService } from "./nutshell-rest.service";
import { NutshellConstantsService } from "./nutshell-constants.service";
import { NutshellDebugController } from "./nutshell-debug.controller";

@Module({
  controllers: [NutshellDebugController],
  providers: [NutshellRpcService, NutshellRestService, NutshellConstantsService],
  exports: [NutshellRpcService, NutshellRestService, NutshellConstantsService],
})
export class NutshellModule {}
