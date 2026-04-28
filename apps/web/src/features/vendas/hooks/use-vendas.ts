"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { ListVendasResponse, ListVendasQuery } from "@sales-hub/contracts";

export function useVendas(params: Omit<ListVendasQuery, "page" | "pageSize"> & {
  page: number;
  pageSize: number;
}) {
  const { page, pageSize, search, startDate, endDate } = params;

  return useQuery({
    queryKey: ["vendas", { page, pageSize, search, startDate, endDate }],
    queryFn: () => {
      const qs = new URLSearchParams();
      qs.set("page", String(page));
      qs.set("pageSize", String(pageSize));
      if (search) qs.set("search", search);
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      return apiClient.get<ListVendasResponse>(`/api/vendas?${qs.toString()}`);
    },
  });
}
