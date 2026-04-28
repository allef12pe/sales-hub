import { useQuery } from "@tanstack/react-query";
import { type LeadDetail } from "@sales-hub/contracts";
import { apiClient } from "@/shared/api/client";

export function useLead(leadNumber: string) {
  return useQuery({
    queryKey: ["leads", leadNumber],
    queryFn: () => apiClient.get<LeadDetail>(`/api/leads/${leadNumber}`),
    enabled: !!leadNumber,
  });
}
