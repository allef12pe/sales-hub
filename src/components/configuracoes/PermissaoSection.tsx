import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useSegmentos, useAllUsuarios, useTimes, useRoles } from "@/hooks/useAdminData";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  permissao: string;
  descricao: string;
}

export default function PermissaoSection({ title, permissao, descricao }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<string>("");
  const [selectedSegmento, setSelectedSegmento] = useState<string>("");

  const { data: segmentos } = useSegmentos();
  const { data: usuarios } = useAllUsuarios();
  const { data: times } = useTimes();
  const { data: roles } = useRoles();

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card>
        <CollapsibleTrigger asChild>
          <CardContent className="p-4 flex items-center justify-between cursor-pointer hover:bg-muted/30 transition-colors">
            <div className="flex items-center gap-3">
              <Switch
                checked={enabled}
                onCheckedChange={(checked) => { setEnabled(checked); if (!checked) setOpen(false); }}
                onClick={(e) => e.stopPropagation()}
              />
              <div>
                <p className="text-sm font-medium">{title}</p>
                <p className="text-xs text-muted-foreground">{descricao}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">{permissao}</Badge>
              <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
            </div>
          </CardContent>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="px-4 pb-4 space-y-3 border-t pt-3">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground font-medium">Quem pode acessar</label>
              <Select value={selectedTarget} onValueChange={setSelectedTarget}>
                <SelectTrigger><SelectValue placeholder="Selecione usuários, times ou funções" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="header-usuarios" disabled>— Usuários —</SelectItem>
                  {(usuarios ?? []).filter(u => u.ativo).map(u => (
                    <SelectItem key={`u-${u.id}`} value={`usuario:${u.id}`}>{u.nome}</SelectItem>
                  ))}
                  <SelectItem value="header-times" disabled>— Times —</SelectItem>
                  {(times ?? []).map(t => (
                    <SelectItem key={`t-${t.id}`} value={`time:${t.id}`}>{t.nome}</SelectItem>
                  ))}
                  <SelectItem value="header-roles" disabled>— Funções —</SelectItem>
                  {(roles ?? []).map(r => (
                    <SelectItem key={`r-${r.id}`} value={`role:${r.id}`}>{r.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground font-medium">Segmento (opcional)</label>
              <Select value={selectedSegmento} onValueChange={setSelectedSegmento}>
                <SelectTrigger><SelectValue placeholder="Todos os segmentos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {(segmentos ?? []).map(s => (
                    <SelectItem key={s.id} value={String(s.id)}>{s.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
