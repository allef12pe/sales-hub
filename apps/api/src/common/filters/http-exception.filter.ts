import type {
  ArgumentsHost,
  ExceptionFilter} from "@nestjs/common";
import {
  Catch,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Request, Response } from "express";

/**
 * HttpExceptionFilter — filtro global de exceções.
 *
 * Garante que TODOS os erros retornem o mesmo shape JSON:
 * {
 *   statusCode: number,
 *   message:    string | string[],
 *   path:       string,
 *   timestamp:  string (ISO 8601)
 * }
 *
 * Registrado globalmente em main.ts (Parte 2).
 * Referência: ADR 0001 — controle total antes do usuário.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Se for uma HttpException do Nest, usa o status dela
    // Caso contrário assume 500 (erro interno não tratado)
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Extrai a mensagem: pode ser string ou objeto { message: string[] }
    let message: string | string[] = "Internal server error";
    if (exception instanceof HttpException) {
      const responseBody = exception.getResponse();
      if (typeof responseBody === "string") {
        message = responseBody;
      } else if (
        typeof responseBody === "object" &&
        responseBody !== null &&
        "message" in responseBody
      ) {
        message = (responseBody as { message: string | string[] }).message;
      }
    }

    // Em desenvolvimento, loga o stack trace completo
    if (
      process.env["NODE_ENV"] !== "production" &&
      exception instanceof Error
    ) {
      console.error(exception.stack);
    }

    response.status(status).json({
      statusCode: status,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
