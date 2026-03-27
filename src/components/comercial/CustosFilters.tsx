import PeriodFilter from "./PeriodFilter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CustosFilters = () => {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <PeriodFilter />

      <Select defaultValue="all">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Campanha" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas as Campanhas</SelectItem>
          <SelectItem value="inbound-linkedin">Inbound LinkedIn</SelectItem>
          <SelectItem value="outbound-email">Outbound Email</SelectItem>
          <SelectItem value="paid-search">Paid Search</SelectItem>
        </SelectContent>
      </Select>

      <Select defaultValue="all">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Conjunto de Anúncios" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="conjunto-a">Conjunto A</SelectItem>
          <SelectItem value="conjunto-b">Conjunto B</SelectItem>
          <SelectItem value="conjunto-c">Conjunto C</SelectItem>
        </SelectContent>
      </Select>

      <Select defaultValue="all">
        <SelectTrigger className="w-[160px] h-9 text-xs">
          <SelectValue placeholder="Anúncios" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="anuncio-1">Anúncio 1</SelectItem>
          <SelectItem value="anuncio-2">Anúncio 2</SelectItem>
          <SelectItem value="anuncio-3">Anúncio 3</SelectItem>
        </SelectContent>
      </Select>

      <Select defaultValue="all">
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
    </div>
  );
};

export default CustosFilters;
