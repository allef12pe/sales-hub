import PeriodFilter from "./PeriodFilter";
import { DateRange } from "react-day-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface LeadsFiltersProps {
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange | undefined) => void;
}

const LeadsFilters = ({ dateRange, onDateRangeChange }: LeadsFiltersProps) => {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <PeriodFilter value={dateRange} onChange={onDateRangeChange} />

      <Select defaultValue="all">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Campanha" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas as Campanhas</SelectItem>
          <SelectItem value="inbound-linkedin">Inbound LinkedIn</SelectItem>
          <SelectItem value="outbound-email">Outbound Email</SelectItem>
          <SelectItem value="paid-search">Paid Search</SelectItem>
          <SelectItem value="partner-referrals">Partner Referrals</SelectItem>
        </SelectContent>
      </Select>

      <Select defaultValue="all">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Source" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os Sources</SelectItem>
          <SelectItem value="google">Google</SelectItem>
          <SelectItem value="linkedin">LinkedIn</SelectItem>
          <SelectItem value="facebook">Facebook</SelectItem>
          <SelectItem value="organico">Orgânico</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

export default LeadsFilters;
