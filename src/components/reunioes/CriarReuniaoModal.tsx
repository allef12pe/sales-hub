import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useAllUsuarios } from "@/hooks/useAdminData";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { usePermissoes } from "@/hooks/usePermissoes";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function CriarReuniaoModal({ open, onClose, onCreated }: Props) {
  const { user } = useAuth();
  const { canViewAgenda } = usePermissoes();
  const { data: usuarios } = useAllUsuarios();

  const [leadNumber, setLeadNumber] = useState("");
  const [closerId, setCloserId] = useState("");
  const [creatorId, setCreatorId] = useState(String(user?.analyticsId ?? ""));
  const [dateTime, setDateTime] = useState("");
  const [linkReuniao, setLinkReuniao] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!leadNumber || !closerId || !dateTime) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    setSaving(true);
    try {
      // TODO: This will call an edge function or webhook for scheduling
      // For now, show a placeholder message
      toast.info("Reunião criada! (Webhook de agendamento será configurado)");
      onCreated();
    } catch (e: any) {
      toast.error(e.message ?? "Erro ao criar reunião.");
    } finally {
      setSaving(false);
    }
  };

  const activeUsers = (usuarios ?? []).filter(u => u.ativo);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova Reunião</DialogTitle>
          <DialogDescription>Preencha os dados para agendar uma nova reunião.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {canViewAgenda && (
            <div className="space-y-1.5">
              <Label>Quem está marcando</Label>
              <Select value={creatorId} onValueChange={setCreatorId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {activeUsers.map(u => (
                    <SelectItem key={u.id} value={String(u.id)}>{u.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Agenda de quem</Label>
            <Select value={closerId} onValueChange={setCloserId}>
              <SelectTrigger><SelectValue placeholder="Selecione o closer" /></SelectTrigger>
              <SelectContent>
                {activeUsers.map(u => (
                  <SelectItem key={u.id} value={String(u.id)}>{u.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Lead Number</Label>
            <Input
              type="number"
              value={leadNumber}
              onChange={(e) => setLeadNumber(e.target.value)}
              placeholder="Ex: 12345"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Data e Horário</Label>
            <Input
              type="datetime-local"
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Link da Reunião (opcional)</Label>
            <Input
              value={linkReuniao}
              onChange={(e) => setLinkReuniao(e.target.value)}
              placeholder="https://meet.google.com/..."
            />
          </div>

          <div className="space-y-1.5">
            <Label>Observações (opcional)</Label>
            <Textarea
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Notas sobre a reunião..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? "Agendando..." : "Agendar Reunião"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
