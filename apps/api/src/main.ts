// Sentry DEVE ser importado antes de qualquer outro módulo
import "./instrument";

import { NestFactory } from "@nestjs/core";
import { Logger } from "nestjs-pino";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Segura os logs no buffer até o logger Pino estar pronto
    bufferLogs: true,
  });

  // Substitui o logger padrão do Nest pelo Pino
  app.useLogger(app.get(Logger));

  // cookie-parser: necessário para ler cookies httpOnly (JWT de auth)
  app.use(cookieParser());

  // Filtro global: todos os erros retornam JSON padronizado
  // { statusCode, message, path, timestamp }
  app.useGlobalFilters(new HttpExceptionFilter());

  // Prefixo global: GET /api/health, POST /api/leads, etc.
  app.setGlobalPrefix("api");

  // CORS com credentials — necessário para cookies httpOnly (auth)
  app.enableCors({
    origin: process.env["CORS_ORIGIN"] ?? "http://localhost:3000",
    credentials: true,
  });

  // Swagger UI em /docs (apenas fora de produção)
  if (process.env["NODE_ENV"] !== "production") {
    const config = new DocumentBuilder()
      .setTitle("Sales Hub API")
      .setDescription("Documentação interna da API do Sales Hub")
      .setVersion("1.0")
      .addCookieAuth("access_token", { type: "apiKey", in: "cookie" })
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("docs", app, document);
  }

  // 0.0.0.0 obrigatório para Docker — sem isso o Traefik não alcança o container
  const port = Number(process.env["PORT"] ?? 4000);
  await app.listen(port, "0.0.0.0");

  app.get(Logger).log(`API rodando em http://0.0.0.0:${port}/api`);
  app.get(Logger).log(`Swagger disponível em http://localhost:${port}/docs`);
}

bootstrap();
