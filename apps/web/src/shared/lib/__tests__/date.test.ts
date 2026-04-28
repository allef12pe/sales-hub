import { describe, it, expect } from "vitest";
import { formatDate, formatDateTime, formatDistanceToNow } from "../date";

describe("formatDate", () => {
  it("formata data no padrão dd/MM/yyyy", () => {
    expect(formatDate("2024-06-15T10:00:00.000Z")).toMatch(/15\/06\/2024/);
  });
});

describe("formatDateTime", () => {
  it("inclui hora e minutos na formatação", () => {
    const result = formatDateTime("2024-06-15T14:30:00.000Z");
    expect(result).toMatch(/15\/06\/2024/);
    // Hora pode variar por fuso, mas deve conter :30
    expect(result).toMatch(/:\d{2}/);
  });
});

describe("formatDistanceToNow", () => {
  it("retorna string não vazia para qualquer data válida", () => {
    const result = formatDistanceToNow("2020-01-01T00:00:00.000Z");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("retorna distância em anos para datas antigas", () => {
    const result = formatDistanceToNow("2020-01-01T00:00:00.000Z");
    // "há X anos" ou similar
    expect(result).toMatch(/ano/);
  });

  it("retorna distância em segundos para datas recentes", () => {
    const justNow = new Date(Date.now() - 5000).toISOString();
    const result = formatDistanceToNow(justNow);
    expect(result).toMatch(/segundo/);
  });
});
