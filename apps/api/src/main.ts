import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Desabilita logs do Nest no bootstrap — usaremos Pino (Parte 2)
    bufferLogs: true,
  });

  // Prefixo global: todas as rotas ficam em /api/...
  // Ex: /api/health, /api/leads, /api/auth/me
  app.setGlobalPrefix("api");

  // CORS: permite o front (Next) em staging e produção
  app.enableCors({
    origin: process.env["CORS_ORIGIN"] ?? "http://localhost:3000",
    credentials: true, // obrigatório para cookies httpOnly (auth)
  });

  // Porta via env — padrão 4000
  // 0.0.0.0 é necessário para o container Docker ser acessível pelo Traefik
  const port = Number(process.env["PORT"] ?? 4000);
  await app.listen(port, "0.0.0.0");

  console.log(`API rodando em http://0.0.0.0:${port}/api`);
}

bootstrap();
