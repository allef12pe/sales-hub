import PeriodFilter from "./PeriodFilter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const AtendimentoFilters = () => {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <PeriodFilter />

      <Select defaultValue="all">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Time" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="closers">Closers</SelectItem>
          <SelectItem value="sdrs">SDRs</SelectItem>
        </SelectContent>
      </Select>

      <Select defaultValue="all">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Colaborador" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="alex">Alex Thompson</SelectItem>
          <SelectItem value="sarah">Sarah Miller</SelectItem>
          <SelectItem value="lucas">Lucas Silva</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

export default AtendimentoFilters;
