"use client";

import { useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Button } from "@/shared/ui/button";
import { DateRangePickerWithShortcuts } from "@/features/funil";
import type { DateRange } from "react-day-picker";
import type { CustosFilters } from "@sales-hub/contracts";

interface Props {
  range: DateRange | undefined;
  onRangeChange: (r: DateRange | undefined) => void;
  campaign: string;
  onCampaignChange: (v: string) => void;
  adset: string;
  onAdsetChange: (v: string) => void;
  ad: string;
  onAdChange: (v: string) => void;
  filters: CustosFilters | undefined;
  isLoadingFilters: boolean;
}

export function CustosFilters({
  range,
  onRangeChange,
  campaign,
  onCampaignChange,
  adset,
  onAdsetChange,
  ad,
  onAdChange,
  filters,
}: Props) {
  // Cascade: adsets filtered by selected campaign
  const availableAdsets = useMemo(() => {
    if (!filters) return [];
    if (!campaign) return filters.adsets;
    return filters.adsets.filter((a) => a.campaign === campaign);
  }, [filters, campaign]);

  // Cascade: ads filtered by selected campaign + adset
  const availableAds = useMemo(() => {
    if (!filters) return [];
    return filters.ads.filter(
      (a) =>
        (!campaign || a.campaign === campaign) &&
        (!adset || a.adset === adset),
    );
  }, [filters, campaign, adset]);

  const hasActiveFilters = !!campaign || !!adset || !!ad;

  function clearFilters() {
    onCampaignChange("");
    onAdsetChange("");
    onAdChange("");
  }

  // When campaign changes, reset downstream
  function handleCampaignChange(v: string) {
    onCampaignChange(v === "__all__" ? "" : v);
    onAdsetChange("");
    onAdChange("");
  }

  // When adset changes, reset ad
  function handleAdsetChange(v: string) {
    onAdsetChange(v === "__all__" ? "" : v);
    onAdChange("");
  }

  function handleAdChange(v: string) {
    onAdChange(v === "__all__" ? "" : v);
  }

  return (
    <div className="flex flex-wrap gap-3 items-center">
      <DateRangePickerWithShortcuts value={range} onChange={onRangeChange} />

      {/* Campaign */}
      <Select value={campaign || "__all__"} onValueChange={handleCampaignChange}>
        <SelectTrigger className="h-9 w-[200px] text-sm">
          <SelectValue placeholder="Todas as campanhas" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Todas as campanhas</SelectItem>
          {filters?.campaigns.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Adset */}
      <Select value={adset || "__all__"} onValueChange={handleAdsetChange}>
        <SelectTrigger className="h-9 w-[200px] text-sm">
          <SelectValue placeholder="Todos os conjuntos" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Todos os conjuntos</SelectItem>
          {availableAdsets.map((a) => (
            <SelectItem key={a.adset} value={a.adset}>
              {a.adset}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Ad */}
      <Select value={ad || "__all__"} onValueChange={handleAdChange}>
        <SelectTrigger className="h-9 w-[180px] text-sm">
          <SelectValue placeholder="Todos os anúncios" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Todos os anúncios</SelectItem>
          {availableAds.map((a) => (
            <SelectItem key={a.ad} value={a.ad}>
              {a.ad}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9">
          Limpar filtros
        </Button>
      )}
    </div>
  );
}
