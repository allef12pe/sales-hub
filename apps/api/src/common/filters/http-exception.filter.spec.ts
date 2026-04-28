import { HttpException, HttpStatus } from "@nestjs/common";
import type { ArgumentsHost } from "@nestjs/common";
import { HttpExceptionFilter } from "./http-exception.filter";
import type { Request, Response } from "express";

const mockJson = jest.fn();
const mockStatus = jest.fn().mockReturnValue({ json: mockJson });

const mockResponse = { status: mockStatus } as unknown as Response;
const mockRequest = { url: "/api/test" } as unknown as Request;

function makeHost(req = mockRequest, res = mockResponse) {
  return {
    switchToHttp: () => ({
      getResponse: () => res,
      getRequest: () => req,
    }),
  } as unknown as ArgumentsHost;
}

describe("HttpExceptionFilter", () => {
  let filter: HttpExceptionFilter;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    filter = new HttpExceptionFilter();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("retorna statusCode e message de uma HttpException", () => {
    filter.catch(new HttpException("Not Found", HttpStatus.NOT_FOUND), makeHost());

    expect(mockStatus).toHaveBeenCalledWith(404);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, message: "Not Found" }),
    );
  });

  it("retorna 500 para erros não-HttpException", () => {
    filter.catch(new Error("boom"), makeHost());

    expect(mockStatus).toHaveBeenCalledWith(500);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 500 }),
    );
  });

  it("inclui o path da requisição na resposta", () => {
    filter.catch(new HttpException("Forbidden", HttpStatus.FORBIDDEN), makeHost());

    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/api/test" }),
    );
  });

  it("extrai array de mensagens de validação do body da exceção", () => {
    const exception = new HttpException(
      { message: ["field is required", "field is invalid"] },
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, makeHost());

    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        message: ["field is required", "field is invalid"],
      }),
    );
  });
});
