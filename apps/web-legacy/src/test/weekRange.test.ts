import { describe, it, expect } from "vitest";
import { getCurrentWeekRange } from "@/lib/weekRange";

describe("getCurrentWeekRange (Brasília, segunda → domingo)", () => {
  it("retorna segunda como início e domingo como fim para uma quarta-feira", () => {
    // 2026-04-29 = quarta-feira
    const ref = new Date("2026-04-29T15:00:00Z");
    const wk = getCurrentWeekRange(ref);
    expect(wk.start).toBe("2026-04-27"); // segunda
    expect(wk.end).toBe("2026-05-03");   // domingo
  });

  it("para a própria segunda, start = essa segunda", () => {
    const ref = new Date("2026-04-27T13:00:00Z");
    const wk = getCurrentWeekRange(ref);
    expect(wk.start).toBe("2026-04-27");
    expect(wk.end).toBe("2026-05-03");
  });

  it("para domingo, retorna a semana corrente (que termina nesse domingo)", () => {
    const ref = new Date("2026-05-03T13:00:00Z");
    const wk = getCurrentWeekRange(ref);
    expect(wk.start).toBe("2026-04-27");
    expect(wk.end).toBe("2026-05-03");
  });
});
