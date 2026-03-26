import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ComercialFilters = () => {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select defaultValue="q1-2024">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Sazonalidade" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="q1-2024">Q1 2024</SelectItem>
          <SelectItem value="q2-2024">Q2 2024</SelectItem>
          <SelectItem value="q3-2024">Q3 2024</SelectItem>
          <SelectItem value="q4-2024">Q4 2024</SelectItem>
        </SelectContent>
      </Select>

      <Select defaultValue="30d">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Período" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="7d">Últimos 7 dias</SelectItem>
          <SelectItem value="15d">Últimos 15 dias</SelectItem>
          <SelectItem value="30d">Últimos 30 dias</SelectItem>
          <SelectItem value="90d">Últimos 90 dias</SelectItem>
        </SelectContent>
      </Select>

      <Select defaultValue="all">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Time" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os Times</SelectItem>
          <SelectItem value="alpha">Time Alpha</SelectItem>
          <SelectItem value="sdr-a">SDR Team A</SelectItem>
          <SelectItem value="closer-a">Closer Team A</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

export default ComercialFilters;
