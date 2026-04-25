import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export type PermTipo = "proprio" | "padrao_funcao" | "padrao_time" | "todos" | "personalizado";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  onApply: (enabled: boolean, tipo: PermTipo) => void;
}

export default function AcaoMassaModal({ open, onOpenChange, count, onApply }: Props) {
  const [enabled, setEnabled] = useState(true);
  const [tipo, setTipo] = useState<PermTipo>("proprio");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Ação em massa ({count} usuários)</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between">
            <Label>Permissão ativa</Label>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>
          {enabled && (
            <div className="space-y-1.5">
              <Label>Tipo de permissão</Label>
              <Select value={tipo} onValueChange={v => setTipo(v as PermTipo)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="proprio">Próprio</SelectItem>
                  <SelectItem value="padrao_funcao">Padrão da função</SelectItem>
                  <SelectItem value="padrao_time">Padrão do time</SelectItem>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="personalizado">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button size="sm" onClick={() => { onApply(enabled, tipo); onOpenChange(false); }}>
            Aplicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
