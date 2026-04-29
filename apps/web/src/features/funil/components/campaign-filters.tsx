"use client";

import { useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { MetaAdRow } from "@sales-hub/contracts";

export interface CampaignFiltersValue {
  campanha: string; // "all" | nome
  conjunto: string;
  anuncio: string;
}

interface Props {
  ads: MetaAdRow[];
  value: CampaignFiltersValue;
  onChange: (next: CampaignFiltersValue) => void;
  isLoading?: boolean;
}

export function CampaignFilters({ ads, value, onChange, isLoading }: Props) {
  const campaigns = useMemo(
    () => Array.from(new Set(ads.map((a) => a.campaign_name).filter(Boolean))).sort(),
    [ads],
  );

  const adsets = useMemo(() => {
    const filtered = value.campanha === "all"
      ? ads
      : ads.filter((a) => a.campaign_name === value.campanha);
    return Array.from(new Set(filtered.map((a) => a.adset_name).filter(Boolean))).sort();
  }, [ads, value.campanha]);

  const anuncios = useMemo(() => {
    const filtered = ads.filter(
      (a) =>
        (value.campanha === "all" || a.campaign_name === value.campanha) &&
        (value.conjunto === "all" || a.adset_name === value.conjunto),
    );
    return Array.from(new Set(filtered.map((a) => a.ad_name).filter(Boolean))).sort();
  }, [ads, value.campanha, value.conjunto]);

  return (
    <div className="flex flex-wrap gap-2">
      <Select
        value={value.campanha}
        onValueChange={(v) => onChange({ campanha: v, conjunto: "all", anuncio: "all" })}
        disabled={isLoading}
      >
        <SelectTrigger className="h-9 w-48">
          <SelectValue placeholder="Todas as campanhas" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas as campanhas</SelectItem>
          {campaigns.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={value.conjunto}
        onValueChange={(v) => onChange({ ...value, conjunto: v, anuncio: "all" })}
        disabled={isLoading}
      >
        <SelectTrigger className="h-9 w-48">
          <SelectValue placeholder="Todos os conjuntos" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os conjuntos</SelectItem>
          {adsets.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={value.anuncio}
        onValueChange={(v) => onChange({ ...value, anuncio: v })}
        disabled={isLoading}
      >
        <SelectTrigger className="h-9 w-48">
          <SelectValue placeholder="Todos os anúncios" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os anúncios</SelectItem>
          {anuncios.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
