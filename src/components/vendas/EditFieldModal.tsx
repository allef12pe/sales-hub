import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface EditFieldModalProps {
  open: boolean;
  onClose: () => void;
  label: string;
  fieldType: "text" | "numeric" | "boolean" | "select" | "textarea" | "date";
  currentValue: string;
  options?: { value: string; label: string }[];
  onSave: (value: string) => Promise<void> | void;
}

export function EditFieldModal({
  open,
  onClose,
  label,
  fieldType,
  currentValue,
  options,
  onSave,
}: EditFieldModalProps) {
  const [value, setValue] = useState(currentValue);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(value);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) onClose();
    else setValue(currentValue);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar {label}</DialogTitle>
          <DialogDescription>Altere o valor e salve.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {fieldType === "text" && (
            <Input value={value} onChange={(e) => setValue(e.target.value)} />
          )}
          {fieldType === "textarea" && (
            <Textarea value={value} onChange={(e) => setValue(e.target.value)} rows={4} />
          )}
          {fieldType === "numeric" && (
            <Input type="number" value={value} onChange={(e) => setValue(e.target.value)} step="0.01" />
          )}
          {fieldType === "boolean" && (
            <div className="flex items-center gap-3">
              <Switch
                checked={value === "true"}
                onCheckedChange={(checked) => setValue(checked ? "true" : "false")}
              />
              <Label>{value === "true" ? "Sim" : "Não"}</Label>
            </div>
          )}
          {fieldType === "select" && options && (
            <Select value={value} onValueChange={setValue}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {fieldType === "date" && (
            <Input type="datetime-local" value={value} onChange={(e) => setValue(e.target.value)} />
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
