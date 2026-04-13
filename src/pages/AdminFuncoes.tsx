import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useRoles, Role } from "@/hooks/useAdminData";
import DefaultPermissoesModal from "@/components/configuracoes/DefaultPermissoesModal";

export default function AdminFuncoes() {
  const navigate = useNavigate();
  const { data: roles = [], isLoading } = useRoles();
  const [permTarget, setPermTarget] = useState<Role | null>(null);

  return (
    <div className="flex flex-col h-full min-h-0">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Administração" },
          { label: "Funções" },
        ]}
        onBack={() => navigate("/configuracoes/perfil")}
      />

      <div className="flex-1 min-h-0 overflow-y-auto mt-3">
        {isLoading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Carregando...</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Função</TableHead>
                <TableHead>ID</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">Nenhuma função encontrada.</TableCell>
                </TableRow>
              ) : roles.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.nome}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{r.id}</Badge></TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPermTarget(r)} title="Permissões padrão">
                      <Shield className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {permTarget && (
        <DefaultPermissoesModal
          open={!!permTarget}
          onOpenChange={o => !o && setPermTarget(null)}
          entityType="role"
          entityId={permTarget.id}
          entityName={permTarget.nome}
        />
      )}
    </div>
  );
}
