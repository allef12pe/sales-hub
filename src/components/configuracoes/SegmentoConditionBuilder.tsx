import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EntidadeAtributo, OPERATOR_LABELS, SegmentoGrupo } from "@/hooks/useAdminCrud";

interface ConditionBuilderProps {
  grupos: SegmentoGrupo[];
  atributos: EntidadeAtributo[];
  onChange: (grupos: SegmentoGrupo[]) => void;
}

function needsValue(operador: string) {
  return !["is null", "is not null"].includes(operador);
}

export default function SegmentoConditionBuilder({ grupos, atributos, onChange }: ConditionBuilderProps) {
  const addGrupo = () => {
    onChange([...grupos, { ordem: grupos.length, condicoes: [{ atributo_id: 0, operador: "=", valor: "" }] }]);
  };

  const removeGrupo = (gi: number) => {
    onChange(grupos.filter((_, i) => i !== gi).map((g, i) => ({ ...g, ordem: i })));
  };

  const addCondicao = (gi: number) => {
    const updated = [...grupos];
    updated[gi] = { ...updated[gi], condicoes: [...updated[gi].condicoes, { atributo_id: 0, operador: "=", valor: "" }] };
    onChange(updated);
  };

  const removeCondicao = (gi: number, ci: number) => {
    const updated = [...grupos];
    updated[gi] = { ...updated[gi], condicoes: updated[gi].condicoes.filter((_, i) => i !== ci) };
    if (updated[gi].condicoes.length === 0) {
      onChange(updated.filter((_, i) => i !== gi).map((g, i) => ({ ...g, ordem: i })));
    } else {
      onChange(updated);
    }
  };

  const updateCondicao = (gi: number, ci: number, field: string, value: any) => {
    const updated = [...grupos];
    const cond = { ...updated[gi].condicoes[ci], [field]: value };
    // Reset operator and value when attribute changes
    if (field === "atributo_id") {
      const attr = atributos.find(a => a.id === value);
      cond.operador = attr?.operadores[0] || "=";
      cond.valor = "";
    }
    updated[gi] = { ...updated[gi], condicoes: updated[gi].condicoes.map((c, i) => i === ci ? cond : c) };
    onChange(updated);
  };

  const getAtributo = (id: number) => atributos.find(a => a.id === id);

  const renderValueInput = (attr: EntidadeAtributo | undefined, valor: string, onChange: (v: string) => void, operador: string) => {
    if (!needsValue(operador)) return null;

    if (attr?.dado_tipo === "enum" && (attr as any).opcoes) {
      const opcoes = (attr as any).opcoes as { valor: string; label: string }[];
      return (
        <Select value={valor} onValueChange={onChange}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Valor" /></SelectTrigger>
          <SelectContent>
            {opcoes.map(o => (
              <SelectItem key={o.valor} value={o.valor}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    if (attr?.dado_tipo === "boolean") {
      return (
        <Select value={valor} onValueChange={onChange}>
          <SelectTrigger className="w-28"><SelectValue placeholder="Valor" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="true">Sim</SelectItem>
            <SelectItem value="false">Não</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    if (attr?.dado_tipo === "numeric") {
      return <Input type="number" placeholder="Valor" value={valor} onChange={e => onChange(e.target.value)} className="w-28" />;
    }

    return <Input placeholder="Valor" value={valor} onChange={e => onChange(e.target.value)} className="w-40" />;
  };

  if (atributos.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">Nenhum atributo disponível para este tipo de entidade.</p>;
  }

  return (
    <div className="space-y-3">
      {grupos.map((grupo, gi) => (
        <div key={gi}>
          {gi > 0 && (
            <div className="flex items-center gap-2 my-2">
              <div className="flex-1 border-t border-border" />
              <Badge variant="outline" className="text-xs font-semibold">OU</Badge>
              <div className="flex-1 border-t border-border" />
            </div>
          )}
          <div className="rounded-md border border-border p-3 space-y-2 bg-muted/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-muted-foreground">Grupo {gi + 1}</span>
              {grupos.length > 1 && (
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeGrupo(gi)}>
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>

            {grupo.condicoes.map((cond, ci) => {
              const attr = getAtributo(cond.atributo_id);
              return (
                <div key={ci} className="flex items-center gap-2 flex-wrap">
                  {ci > 0 && <Badge variant="secondary" className="text-xs">E</Badge>}

                  <Select
                    value={cond.atributo_id ? String(cond.atributo_id) : ""}
                    onValueChange={v => updateCondicao(gi, ci, "atributo_id", Number(v))}
                  >
                    <SelectTrigger className="w-36"><SelectValue placeholder="Atributo" /></SelectTrigger>
                    <SelectContent>
                      {atributos.map(a => (
                        <SelectItem key={a.id} value={String(a.id)}>{a.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {cond.atributo_id > 0 && (
                    <Select value={cond.operador} onValueChange={v => updateCondicao(gi, ci, "operador", v)}>
                      <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(attr?.operadores || []).map(op => (
                          <SelectItem key={op} value={op}>{OPERATOR_LABELS[op] || op}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {cond.atributo_id > 0 && renderValueInput(attr, cond.valor, v => updateCondicao(gi, ci, "valor", v), cond.operador)}

                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" onClick={() => removeCondicao(gi, ci)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              );
            })}

            <Button variant="ghost" size="sm" className="text-xs mt-1" onClick={() => addCondicao(gi)}>
              <Plus className="h-3 w-3 mr-1" /> Adicionar condição (E)
            </Button>
          </div>
        </div>
      ))}

      <Button variant="outline" size="sm" className="w-full text-xs" onClick={addGrupo}>
        <Plus className="h-3 w-3 mr-1" /> Adicionar grupo (OU)
      </Button>
    </div>
  );
}
