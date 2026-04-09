import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: Array<{ id: number; nome: string }>;
  times: Array<{ id: number; nome: string }>;
  segmentos: Array<{ id: number; nome: string }>;
  usuarios: Array<{ id: number; nome: string }>;
  initialRoles: number[];
  initialTimes: number[];
  initialSegmentos: number[];
  initialUsuarios: number[];
  onConfirm: (data: { roles: number[]; times: number[]; segmentos: number[]; usuarios: number[] }) => void;
}

export default function PermissaoCustomModal({
  open, onOpenChange, roles, times, segmentos, usuarios,
  initialRoles, initialTimes, initialSegmentos, initialUsuarios, onConfirm,
}: Props) {
  const [selRoles, setSelRoles] = useState<number[]>(initialRoles);
  const [selTimes, setSelTimes] = useState<number[]>(initialTimes);
  const [selSegmentos, setSelSegmentos] = useState<number[]>(initialSegmentos);
  const [selUsuarios, setSelUsuarios] = useState<number[]>(initialUsuarios);

  // Sync state when modal reopens or initial values change
  useEffect(() => {
    if (open) {
      setSelRoles(initialRoles);
      setSelTimes(initialTimes);
      setSelSegmentos(initialSegmentos);
      setSelUsuarios(initialUsuarios);
    }
  }, [open, initialRoles, initialTimes, initialSegmentos, initialUsuarios]);

  const toggle = (arr: number[], setArr: (v: number[]) => void, id: number) => {
    setArr(arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]);
  };

  const renderList = (items: Array<{ id: number; nome: string }>, selected: number[], setSelected: (v: number[]) => void) => (
    <ScrollArea className="h-60">
      <div className="space-y-2 p-1">
        {items.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Nenhum item disponível</p>}
        {items.map(item => (
          <label key={item.id} className="flex items-center gap-2 cursor-pointer py-1.5 px-2 rounded hover:bg-muted">
            <Checkbox checked={selected.includes(item.id)} onCheckedChange={() => toggle(selected, setSelected, item.id)} />
            <span className="text-sm">{item.nome}</span>
          </label>
        ))}
      </div>
    </ScrollArea>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Permissão personalizada</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="funcoes">
          <TabsList className="w-full">
            <TabsTrigger value="funcoes" className="flex-1">Funções</TabsTrigger>
            <TabsTrigger value="times" className="flex-1">Times</TabsTrigger>
            <TabsTrigger value="segmentos" className="flex-1">Segmentos</TabsTrigger>
            <TabsTrigger value="usuarios" className="flex-1">Usuários</TabsTrigger>
          </TabsList>
          <TabsContent value="funcoes">{renderList(roles, selRoles, setSelRoles)}</TabsContent>
          <TabsContent value="times">{renderList(times, selTimes, setSelTimes)}</TabsContent>
          <TabsContent value="segmentos">{renderList(segmentos, selSegmentos, setSelSegmentos)}</TabsContent>
          <TabsContent value="usuarios">{renderList(usuarios, selUsuarios, setSelUsuarios)}</TabsContent>
        </Tabs>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button size="sm" onClick={() => { onConfirm({ roles: selRoles, times: selTimes, segmentos: selSegmentos, usuarios: selUsuarios }); onOpenChange(false); }}>
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
