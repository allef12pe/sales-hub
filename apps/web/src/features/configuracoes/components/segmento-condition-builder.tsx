"use client";

import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import { OPERATOR_LABELS } from "@sales-hub/contracts";
import type { EntidadeAtributo, SegmentoGrupo } from "@sales-hub/contracts";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  grupos: SegmentoGrupo[];
  atributos: EntidadeAtributo[];
  onChange: (grupos: SegmentoGrupo[]) => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function needsValue(operador: string) {
  return !["is null", "is not null"].includes(operador);
}

function getAtributo(atributos: EntidadeAtributo[], id: string) {
  return atributos.find((a) => a.id === id);
}

// ── Value input ───────────────────────────────────────────────────────────────

function ValueInput({
  attr,
  valor,
  operador,
  onChange,
}: {
  attr: EntidadeAtributo | undefined;
  valor: string;
  operador: string;
  onChange: (v: string) => void;
}) {
  if (!needsValue(operador)) return null;

  if (attr?.dadoTipo === "enum" && attr.opcoes) {
    return (
      <Select value={valor} onValueChange={onChange}>
        <SelectTrigger className="w-36">
          <SelectValue placeholder="Valor" />
        </SelectTrigger>
        <SelectContent>
          {attr.opcoes.map((o) => (
            <SelectItem key={o.valor} value={o.valor}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (attr?.dadoTipo === "boolean") {
    return (
      <Select value={valor} onValueChange={onChange}>
        <SelectTrigger className="w-28">
          <SelectValue placeholder="Valor" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="true">Sim</SelectItem>
          <SelectItem value="false">Não</SelectItem>
        </SelectContent>
      </Select>
    );
  }

  if (attr?.dadoTipo === "numeric") {
    return (
      <Input
        type="number"
        placeholder="Valor"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="w-28"
      />
    );
  }

  return (
    <Input
      placeholder="Valor"
      value={valor}
      onChange={(e) => onChange(e.target.value)}
      className="w-40"
    />
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function SegmentoConditionBuilder({ grupos, atributos, onChange }: Props) {
  const addGrupo = () => {
    onChange([
      ...grupos,
      { ordem: grupos.length, condicoes: [{ atributoId: "", operador: "=", valor: "" }] },
    ]);
  };

  const removeGrupo = (gi: number) => {
    onChange(grupos.filter((_, i) => i !== gi).map((g, i) => ({ ...g, ordem: i })));
  };

  const addCondicao = (gi: number) => {
    const updated = [...grupos];
    const grupo = updated[gi];
    if (!grupo) return;
    updated[gi] = { ...grupo, condicoes: [...grupo.condicoes, { atributoId: "", operador: "=", valor: "" }] };
    onChange(updated);
  };

  const removeCondicao = (gi: number, ci: number) => {
    const updated = [...grupos];
    const grupo = updated[gi];
    if (!grupo) return;
    const newCondicoes = grupo.condicoes.filter((_, i) => i !== ci);
    if (newCondicoes.length === 0) {
      onChange(updated.filter((_, i) => i !== gi).map((g, i) => ({ ...g, ordem: i })));
    } else {
      updated[gi] = { ...grupo, condicoes: newCondicoes };
      onChange(updated);
    }
  };

  const updateCondicao = (
    gi: number,
    ci: number,
    field: "atributoId" | "operador" | "valor",
    value: string,
  ) => {
    const updated = [...grupos];
    const grupo = updated[gi];
    if (!grupo) return;
    const condicoes = [...grupo.condicoes];
    const cond = { ...condicoes[ci]! };

    if (field === "atributoId") {
      const attr = getAtributo(atributos, value);
      cond.atributoId = value;
      cond.operador = attr?.operadores[0] ?? "=";
      cond.valor = "";
    } else {
      cond[field] = value;
    }

    condicoes[ci] = cond;
    updated[gi] = { ...grupo, condicoes };
    onChange(updated);
  };

  if (atributos.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        Nenhum atributo disponível para este tipo de entidade.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {grupos.map((grupo, gi) => (
        <div key={gi}>
          {gi > 0 && (
            <div className="flex items-center gap-2 my-2">
              <div className="flex-1 border-t border-border" />
              <Badge variant="outline" className="text-xs font-semibold">
                OU
              </Badge>
              <div className="flex-1 border-t border-border" />
            </div>
          )}

          <div className="rounded-md border border-border p-3 space-y-2 bg-muted/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-muted-foreground">Grupo {gi + 1}</span>
              {grupos.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => removeGrupo(gi)}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>

            {grupo.condicoes.map((cond, ci) => {
              const attr = getAtributo(atributos, cond.atributoId);
              return (
                <div key={ci} className="flex items-center gap-2 flex-wrap">
                  {ci > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      E
                    </Badge>
                  )}

                  <Select
                    value={cond.atributoId}
                    onValueChange={(v) => updateCondicao(gi, ci, "atributoId", v)}
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue placeholder="Atributo" />
                    </SelectTrigger>
                    <SelectContent>
                      {atributos.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {cond.atributoId && (
                    <Select
                      value={cond.operador}
                      onValueChange={(v) => updateCondicao(gi, ci, "operador", v)}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(attr?.operadores ?? []).map((op) => (
                          <SelectItem key={op} value={op}>
                            {OPERATOR_LABELS[op] ?? op}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {cond.atributoId && (
                    <ValueInput
                      attr={attr}
                      valor={cond.valor}
                      operador={cond.operador}
                      onChange={(v) => updateCondicao(gi, ci, "valor", v)}
                    />
                  )}

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive shrink-0"
                    onClick={() => removeCondicao(gi, ci)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              );
            })}

            <Button
              variant="ghost"
              size="sm"
              className="text-xs mt-1"
              onClick={() => addCondicao(gi)}
            >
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
