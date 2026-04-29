"use client";

import { X } from "lucide-react";
import type { DateRange as DayRange } from "react-day-picker";
import { DateRangePickerWithShortcuts } from "@/features/funil";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Button } from "@/shared/ui/button";

interface SourceOption {
  source_id: string;
  source_name: string;
}

interface Props {
  range: DayRange | undefined;
  onRangeChange: (r: DayRange | undefined) => void;
  campaigns: string[];
  sources: SourceOption[];
  campaign: string;
  onCampaignChange: (v: string) => void;
  source: string;
  onSourceChange: (v: string) => void;
  isLoadingFilters?: boolean;
}

export function LeadsDashboardFilters({
  range,
  onRangeChange,
  campaigns,
  sources,
  campaign,
  onCampaignChange,
  source,
  onSourceChange,
  isLoadingFilters,
}: Props) {
  const hasActiveFilters = campaign !== "all" || source !== "all";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <DateRangePickerWithShortcuts value={range} onChange={onRangeChange} />

      <Select value={campaign} onValueChange={onCampaignChange} disabled={isLoadingFilters}>
        <SelectTrigger className="h-9 text-sm w-[200px]">
          <SelectValue placeholder="Todas as campanhas" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas as campanhas</SelectItem>
          {campaigns.filter((c) => c !== "").map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={source} onValueChange={onSourceChange} disabled={isLoadingFilters}>
        <SelectTrigger className="h-9 text-sm w-[180px]">
          <SelectValue placeholder="Todos os sources" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os sources</SelectItem>
          {sources.map((s) => (
            <SelectItem key={s.source_id} value={s.source_id}>
              {s.source_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 text-muted-foreground"
          onClick={() => {
            onCampaignChange("all");
            onSourceChange("all");
          }}
        >
          <X className="h-3.5 w-3.5" />
          Limpar
        </Button>
      )}
    </div>
  );
}
