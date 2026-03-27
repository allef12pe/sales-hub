import PeriodFilter from "./PeriodFilter";
import { DateRange } from "react-day-picker";

interface AtendimentoFiltersProps {
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange | undefined) => void;
}

const AtendimentoFilters = ({ dateRange, onDateRangeChange }: AtendimentoFiltersProps) => {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <PeriodFilter value={dateRange} onChange={onDateRangeChange} />
    </div>
  );
};

export default AtendimentoFilters;
