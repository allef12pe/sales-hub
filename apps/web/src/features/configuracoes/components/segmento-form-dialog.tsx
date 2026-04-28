"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SegmentoConditionBuilder } from "./segmento-condition-builder";
import {
  useEntidadeAtributos,
  useSegmentoDetalhe,
  useCreateSegmento,
  useUpdateSegmento,
} from "../hooks/use-segmentos";
import { toast } from "sonner";
import type { Segmento, SegmentoGrupo } from "@sales-hub/contracts";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  open: boolean;
  editing: Segmento | null;
  onClose: () => void;
}

// ── Form state ────────────────────────────────────────────────────────────────

const DEFAULT_FORM = { nome: "", descricao: "", entidadeTipo: "lead", ativo: true };
const DEFAULT_GRUPOS: SegmentoGrupo[] = [
  { ordem: 0, condicoes: [{ atributoId: "", operador: "=", valor: "" }] },
];

// ── Dialog ────────────────────────────────────────────────────────────────────

export function SegmentoFormDialog({ open, editing, onClose }: Props) {
  const isNew = !editing?.id;

  const [form, setForm] = useState(DEFAULT_FORM);
  const [grupos, setGrupos] = useState<SegmentoGrupo[]>(DEFAULT_GRUPOS);

  const { data: atributosData } = useEntidadeAtributos(form.entidadeTipo);
  const atributos = atributosData?.data ?? [];

  const { data: detalhe, isFetching: fetchingDetalhe } = useSegmentoDetalhe(
    editing?.id ?? null,
  );

  const createMutation = useCreateSegmento();
  const updateMutation = useUpdateSegmento();

  // Populate form when editing
  useEffect(() => {
    if (editing) {
      setForm({
        nome: editing.nome,
        descricao: editing.descricao ?? "",
        entidadeTipo: editing.entidadeTipo,
        ativo: editing.ativo,
      });
      setGrupos(DEFAULT_GRUPOS);
    } else {
      setForm(DEFAULT_FORM);
      setGrupos(DEFAULT_GRUPOS);
    }
  }, [editing]);

  // Populate grupos from detail fetch
  useEffect(() => {
    if (detalhe && !isNew) {
      setGrupos(
        detalhe.grupos.length > 0
          ? detalhe.grupos
          : DEFAULT_GRUPOS,
      );
    }
  }, [detalhe, isNew]);

  const handleSave = async () => {
    if (!form.nome.trim()) {
      toast.error("Nome obrigatório");
      return;
    }

    const cleanGrupos = grupos
      .map((g) => ({ ...g, condicoes: g.condicoes.filter((c) => c.atributoId !== "") }))
      .filter((g) => g.condicoes.length > 0);

    try {
      if (isNew) {
        await createMutation.mutateAsync({
          nome: form.nome,
          descricao: form.descricao || null,
          entidadeTipo: form.entidadeTipo,
          ativo: form.ativo,
          grupos: cleanGrupos,
        });
        toast.success("Segmento criado!");
      } else {
        await updateMutation.mutateAsync({
          id: editing!.id,
          nome: form.nome,
          descricao: form.descricao || null,
          entidadeTipo: form.entidadeTipo,
          ativo: form.ativo,
          grupos: cleanGrupos,
        });
        toast.success("Segmento atualizado!");
      }
      onClose();
    } catch {
      toast.error("Erro ao salvar segmento");
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isNew ? "Novo Segmento" : "Editar Segmento"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              placeholder="Nome"
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
            />
            <Select
              value={form.entidadeTipo}
              onValueChange={(v) => setForm((f) => ({ ...f, entidadeTipo: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lead">Lead</SelectItem>
                <SelectItem value="reuniao">Reunião</SelectItem>
                <SelectItem value="won">Won</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Input
            placeholder="Descrição (ex: Leads com faturamento > 50k)"
            value={form.descricao}
            onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
          />

          <div className="flex items-center gap-2">
            <Switch
              checked={form.ativo}
              onCheckedChange={(v) => setForm((f) => ({ ...f, ativo: v }))}
            />
            <span className="text-sm">Ativo</span>
          </div>

          <div>
            <h4 className="text-sm font-medium mb-2">Condições</h4>
            {fetchingDetalhe ? (
              <p className="text-sm text-muted-foreground py-4">Carregando condições...</p>
            ) : (
              <SegmentoConditionBuilder
                grupos={grupos}
                atributos={atributos}
                onChange={setGrupos}
              />
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isPending}>
            {isPending ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
