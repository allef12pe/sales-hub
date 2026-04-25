import { useState, useRef } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEntidadeAtributos, OPERATOR_LABELS, type EntidadeAtributo } from "@/hooks/useAdminCrud";

export interface DynamicFilter {
  code: string;
  operador: string;
  valor: string;
  label: string;
}

interface Props {
  filters: DynamicFilter[];
  onChange: (filters: DynamicFilter[]) => void;
}

export function DynamicFilterBuilder({ filters, onChange, entidadeTipo = "lead" }: Props & { entidadeTipo?: string }) {
  const { data: atributos } = useEntidadeAtributos(entidadeTipo);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedAttrId, setSelectedAttrId] = useState<number | null>(null);
  const [selectedOp, setSelectedOp] = useState("");
  const [selectedVal, setSelectedVal] = useState("");
  const popoverRef = useRef<HTMLDivElement>(null);

  const selectedAttr = atributos?.find((a) => a.id === selectedAttrId);

  const needsValue = (op: string) => !["is null", "is not null"].includes(op);

  const handleAdd = () => {
    if (!selectedAttr || !selectedOp) return;
    if (needsValue(selectedOp) && !selectedVal) return;

    const opLabel = OPERATOR_LABELS[selectedOp] || selectedOp;
    let valLabel = selectedVal;
    if (selectedAttr.dado_tipo === "enum" && selectedAttr.opcoes) {
      const opt = selectedAttr.opcoes.find((o) => o.valor === selectedVal);
      if (opt) valLabel = opt.label;
    }
    if (selectedAttr.dado_tipo === "boolean") {
      valLabel = selectedVal === "true" ? "Sim" : "Não";
    }

    const displayLabel = needsValue(selectedOp)
      ? `${selectedAttr.label} ${opLabel} ${valLabel}`
      : `${selectedAttr.label} ${opLabel}`;

    onChange([
      ...filters,
      { code: selectedAttr.code, operador: selectedOp, valor: selectedVal, label: displayLabel },
    ]);

    setSelectedAttrId(null);
    setSelectedOp("");
    setSelectedVal("");
    setAddOpen(false);
  };

  const removeFilter = (index: number) => {
    onChange(filters.filter((_, i) => i !== index));
  };

  const renderValueInput = () => {
    if (!selectedAttr || !needsValue(selectedOp)) return null;

    if (selectedAttr.dado_tipo === "enum" && selectedAttr.opcoes) {
      const opcoes = selectedAttr.opcoes;
      return (
        <Select value={selectedVal} onValueChange={setSelectedVal}>
          <SelectTrigger className="w-full h-8 text-xs">
            <SelectValue placeholder="Valor" />
          </SelectTrigger>
          <SelectContent container={popoverRef.current}>
            {opcoes.map((o) => (
              <SelectItem key={o.valor} value={o.valor} className="text-xs">
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    if (selectedAttr.dado_tipo === "boolean") {
      return (
        <Select value={selectedVal} onValueChange={setSelectedVal}>
          <SelectTrigger className="w-full h-8 text-xs">
            <SelectValue placeholder="Valor" />
          </SelectTrigger>
          <SelectContent container={popoverRef.current}>
            <SelectItem value="true" className="text-xs">Sim</SelectItem>
            <SelectItem value="false" className="text-xs">Não</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    if (selectedAttr.dado_tipo === "numeric") {
      return (
        <Input
          type="number"
          placeholder="Valor"
          value={selectedVal}
          onChange={(e) => setSelectedVal(e.target.value)}
          className="h-8 text-xs"
        />
      );
    }

    if (selectedAttr.dado_tipo === "date" || selectedAttr.dado_tipo === "timestamptz") {
      return (
        <Input
          type="date"
          value={selectedVal}
          onChange={(e) => setSelectedVal(e.target.value)}
          className="h-8 text-xs"
        />
      );
    }

    return (
      <Input
        placeholder="Valor"
        value={selectedVal}
        onChange={(e) => setSelectedVal(e.target.value)}
        className="h-8 text-xs"
      />
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {filters.map((f, i) => (
        <Badge key={i} variant="secondary" className="text-xs gap-1 pl-2 pr-1 py-1 font-normal">
          {f.label}
          <button
            onClick={() => removeFilter(i)}
            className="ml-0.5 rounded-full hover:bg-muted p-0.5"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      <Popover open={addOpen} onOpenChange={setAddOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
            <Plus className="h-3 w-3" /> Filtro
          </Button>
        </PopoverTrigger>
        <PopoverContent ref={popoverRef} className="w-64 p-3 space-y-2" align="start">
          <p className="text-xs font-medium text-muted-foreground">Adicionar filtro</p>

          <Select
            value={selectedAttrId ? String(selectedAttrId) : ""}
            onValueChange={(v) => {
              const id = Number(v);
              setSelectedAttrId(id);
              const attr = atributos?.find((a) => a.id === id);
              setSelectedOp(attr?.operadores?.[0] || "=");
              setSelectedVal("");
            }}
          >
            <SelectTrigger className="w-full h-8 text-xs">
              <SelectValue placeholder="Atributo" />
            </SelectTrigger>
            <SelectContent container={popoverRef.current}>
              {(atributos ?? []).map((a) => (
                <SelectItem key={a.id} value={String(a.id)} className="text-xs">
                  {a.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedAttr && (
            <Select value={selectedOp} onValueChange={(v) => { setSelectedOp(v); setSelectedVal(""); }}>
              <SelectTrigger className="w-full h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent container={popoverRef.current}>
                {(selectedAttr.operadores || []).map((op) => (
                  <SelectItem key={op} value={op} className="text-xs">
                    {OPERATOR_LABELS[op] || op}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {selectedAttr && renderValueInput()}

          <Button
            size="sm"
            className="w-full h-8 text-xs"
            disabled={!selectedAttr || !selectedOp || (needsValue(selectedOp) && !selectedVal)}
            onClick={handleAdd}
          >
            Adicionar
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  );
}
