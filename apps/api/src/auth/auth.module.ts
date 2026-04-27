import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./jwt.strategy";
import { JwtAuthGuard } from "./jwt-auth.guard";

@Module({
  imports: [
    PassportModule,
    // registerAsync garante que process.env já foi carregado
    // antes de ler JWT_SECRET e JWT_ACCESS_TTL
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env["JWT_SECRET"],
        signOptions: {
          // ms@3 usa StringValue (template literal) em vez de string genérica;
          // o valor em runtime é sempre válido (ex: "15m"), o cast é seguro.
          expiresIn: (process.env["JWT_ACCESS_TTL"] ?? "15m") as "15m",
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard],
  // Exporta o guard para outros módulos usarem sem re-importar AuthModule
  exports: [JwtAuthGuard, AuthService],
})
export class AuthModule {}
