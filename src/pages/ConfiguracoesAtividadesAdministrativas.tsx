import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Play, ShieldAlert } from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/use-toast";
import { usePermissoes } from "@/hooks/usePermissoes";
import { cn } from "@/lib/utils";

type ActivityKey = "corrige-bant";

export default function ConfiguracoesAtividadesAdministrativas() {
  const navigate = useNavigate();
  const { isAdmin } = usePermissoes();
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [runningKey, setRunningKey] = useState<ActivityKey | null>(null);

  const formattedDate = useMemo(
    () => (selectedDate ? format(selectedDate, "dd-MM-yyyy", { locale: ptBR }) : ""),
    [selectedDate],
  );
  const requestDate = useMemo(() => (selectedDate ? format(selectedDate, "yyyy-MM-dd") : ""), [selectedDate]);

  if (!isAdmin) {
    return <Navigate to="/configuracoes/perfil" replace />;
  }

  const handleExecute = async (activityKey: ActivityKey) => {
    if (!selectedDate) {
      toast({
        title: "Selecione uma data",
        description: "Escolha uma data para preparar a execução da atividade.",
        variant: "destructive",
      });
      return;
    }

    setRunningKey(activityKey);

    try {
      const response = await fetch("https://n8n.metodo12p.com.br/webhook-test/corrige-bant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          date: requestDate,
        }),
      });

      if (!response.ok) {
        throw new Error("Não foi possível executar a atividade no momento.");
      }

      toast({
        title: "Execução iniciada",
        description: `A atividade Corrige Bant foi enviada com a data ${formattedDate}.`,
      });
    } catch (_error) {
      toast({
        title: "Erro ao executar",
        description: "Não foi possível enviar a atividade para a automação. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setRunningKey((current) => (current === activityKey ? null : current));
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Atividades administrativas" },
        ]}
        onBack={() => navigate("/configuracoes")}
      />

      <div className="flex-1 min-h-0 overflow-y-auto mt-3 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Atividades administrativas</CardTitle>
            <CardDescription>
              Execute rotinas operacionais de manutenção com parâmetros controlados pela interface.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="rounded-md border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[18%]">Título</TableHead>
                    <TableHead className="w-[42%]">Descrição</TableHead>
                    <TableHead className="w-[24%]">Parâmetros</TableHead>
                    <TableHead className="w-[16%] text-right">Executar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Corrige Bant</TableCell>
                    <TableCell className="text-sm text-muted-foreground leading-6">
                      Essa atividade tem como objetivo corrigir a quantidade de BANTs em um determinado dia. Ela busca
                      activities que estão no Nutshell mas não estão nos nossos registros e busca as leads deletadas
                      para que essa informação seja refletida nos nossos registros.
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-2 max-w-[240px]">
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !selectedDate && "text-muted-foreground",
                              )}
                            >
                              <CalendarIcon className="h-4 w-4" />
                              {formattedDate || "Selecionar data"}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={selectedDate}
                              onSelect={setSelectedDate}
                              initialFocus
                              className={cn("p-3 pointer-events-auto")}
                            />
                          </PopoverContent>
                        </Popover>
                        <p className="text-xs text-muted-foreground">Formato gerado: {formattedDate || "dd-mm-aaaa"}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        onClick={() => handleExecute("corrige-bant")}
                        disabled={runningKey === "corrige-bant"}
                        className="min-w-[122px]"
                      >
                        {runningKey === "corrige-bant" ? (
                          "Preparando..."
                        ) : (
                          <>
                            <Play className="h-4 w-4" />
                            Executar
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start gap-3 pt-6">
            <ShieldAlert className="h-5 w-5 text-muted-foreground shrink-0" />
            <p className="text-sm text-muted-foreground leading-6">
              A execução envia a data selecionada para a automação configurada, mantendo o disparo operacional direto
              pela interface administrativa.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}