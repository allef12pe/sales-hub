import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { KpiCard, KpiCardSkeleton } from "../components/kpi-card";

describe("KpiCard", () => {
  it("exibe label e valor", () => {
    render(<KpiCard label="Taxa RR" value="60%" />);
    expect(screen.getByText("Taxa RR")).toBeInTheDocument();
    expect(screen.getByText("60%")).toBeInTheDocument();
  });

  it("exibe sub quando fornecido", () => {
    render(<KpiCard label="Taxa RR" value="60%" sub="RR / RA" />);
    expect(screen.getByText("RR / RA")).toBeInTheDocument();
  });

  it("aplica cor green corretamente", () => {
    const { container } = render(<KpiCard label="RR" value={12} color="green" />);
    expect(container.querySelector(".text-emerald-400")).toBeInTheDocument();
  });
});

describe("KpiCardSkeleton", () => {
  it("renderiza com animate-pulse", () => {
    const { container } = render(<KpiCardSkeleton />);
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });
});
