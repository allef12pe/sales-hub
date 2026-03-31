import { useMemo } from "react";
import { RotateCcw } from "lucide-react";
import PeriodFilter from "./PeriodFilter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { MetaAdRow } from "@/hooks/useMetaAds";
import { Skeleton } from "@/components/ui/skeleton";

export interface CustosFilterValues {
  campanha: string;
  conjunto: string;
  anuncio: string;
  closer: string;
}

interface CustosFiltersProps {
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange | undefined) => void;
  metaAds?: MetaAdRow[];
  isLoadingMeta?: boolean;
  filters?: CustosFilterValues;
  onFiltersChange?: (filters: CustosFilterValues) => void;
  hideCloser?: boolean;
  onClearAll?: () => void;
}

const CustosFilters = ({
  dateRange,
  onDateRangeChange,
  metaAds = [],
  isLoadingMeta = false,
  filters = { campanha: "all", conjunto: "all", anuncio: "all", closer: "all" },
  onFiltersChange,
  hideCloser = false,
  onClearAll,
}: CustosFiltersProps) => {
  const campaigns = useMemo(
    () => [...new Set(metaAds.map((a) => a.campaign_name))].sort(),
    [metaAds]
  );

  const adsets = useMemo(() => {
    const filtered =
      filters.campanha === "all"
        ? metaAds
        : metaAds.filter((a) => a.campaign_name === filters.campanha);
    return [...new Set(filtered.map((a) => a.adset_name))].sort();
  }, [metaAds, filters.campanha]);

  const ads = useMemo(() => {
    let filtered = metaAds;
    if (filters.campanha !== "all")
      filtered = filtered.filter((a) => a.campaign_name === filters.campanha);
    if (filters.conjunto !== "all")
      filtered = filtered.filter((a) => a.adset_name === filters.conjunto);
    return [...new Set(filtered.map((a) => a.ad_name))].sort();
  }, [metaAds, filters.campanha, filters.conjunto]);

  const update = (key: keyof CustosFilterValues, value: string) => {
    if (!onFiltersChange) return;
    const next = { ...filters, [key]: value };
    // cascade reset
    if (key === "campanha") {
      next.conjunto = "all";
      next.anuncio = "all";
    }
    if (key === "conjunto") {
      next.anuncio = "all";
    }
    onFiltersChange(next);
  };

  const renderSelect = (
    label: string,
    options: string[],
    value: string,
    key: keyof CustosFilterValues
  ) => (
    <Select value={value} onValueChange={(v) => update(key, v)}>
      <SelectTrigger className="w-[180px] h-9 text-xs">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todas</SelectItem>
        {options.map((opt) => (
          <SelectItem key={opt} value={opt}>
            {opt}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <PeriodFilter value={dateRange} onChange={onDateRangeChange} />

      {isLoadingMeta ? (
        <>
          <Skeleton className="w-[180px] h-9 rounded-md" />
          <Skeleton className="w-[180px] h-9 rounded-md" />
          <Skeleton className="w-[180px] h-9 rounded-md" />
        </>
      ) : (
        <>
          {renderSelect("Campanha", campaigns, filters.campanha, "campanha")}
          {renderSelect("Conjunto de Anúncios", adsets, filters.conjunto, "conjunto")}
          {renderSelect("Anúncios", ads, filters.anuncio, "anuncio")}
        </>
      )}

      {!hideCloser && (
        <Select
          value={filters.closer}
          onValueChange={(v) => update("closer", v)}
        >
          <SelectTrigger className="w-[160px] h-9 text-xs">
            <SelectValue placeholder="Closer" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="alex">Alex Thompson</SelectItem>
            <SelectItem value="sarah">Sarah Miller</SelectItem>
            <SelectItem value="lucas">Lucas Silva</SelectItem>
          </SelectContent>
        </Select>
      )}

      {onClearAll && (
        <Button
          variant="ghost"
          size="sm"
          className="h-9 text-xs text-muted-foreground hover:text-foreground gap-1.5"
          onClick={onClearAll}
        >
          <RotateCcw className="h-3 w-3" />
          Limpar Filtros
        </Button>
      )}
    </div>
  );
};

export default CustosFilters;
