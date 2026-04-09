import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissoes } from "@/hooks/usePermissoes";
import SubviewHeader from "@/components/configuracoes/SubviewHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Shield, Eye, Plus, Pencil, Trash2 } from "lucide-react";

const PERMISSAO_LABELS: Record<string, string> = {
  "leads.criar": "Criar leads",
  "leads.ver": "Visualizar leads",
  "leads.editar": "Editar leads",
  "leads.deletar": "Deletar leads",
  "reunioes.criar": "Criar reuniões",
  "reunioes.ver": "Visualizar reuniões",
  "reunioes.editar": "Editar reuniões",
  "reunioes.deletar": "Deletar reuniões",
};

const ESCOPO_LABELS: Record<string, string> = {
  proprio: "Somente próprios",
  all: "Todos",
  role: "Por função",
  time: "Por time",
  segmento: "Por segmento",
};

const ESCOPO_ICONS: Record<string, React.ReactNode> = {
  proprio: <Eye className="h-3.5 w-3.5" />,
  all: <Shield className="h-3.5 w-3.5" />,
  role: <Shield className="h-3.5 w-3.5" />,
  time: <Shield className="h-3.5 w-3.5" />,
  segmento: <Shield className="h-3.5 w-3.5" />,
};

function getActionIcon(permissao: string) {
  if (permissao.includes("criar")) return <Plus className="h-3.5 w-3.5" />;
  if (permissao.includes("ver")) return <Eye className="h-3.5 w-3.5" />;
  if (permissao.includes("editar")) return <Pencil className="h-3.5 w-3.5" />;
  if (permissao.includes("deletar")) return <Trash2 className="h-3.5 w-3.5" />;
  return <Shield className="h-3.5 w-3.5" />;
}

export default function ConfiguracoesPerfil() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { permissions, isAdmin } = usePermissoes();

  const grouped = (permissions as any[]).reduce((acc: Record<string, any[]>, p: any) => {
    const key = p.permissao || "outros";
    if (!acc[key]) acc[key] = [];
    acc[key].push(p);
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-full min-h-0">
      <SubviewHeader
        breadcrumbs={[
          { label: "Configurações", onClick: () => navigate("/configuracoes") },
          { label: "Perfil" },
        ]}
        onBack={() => navigate("/configuracoes")}
      />
      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 mt-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Meu Perfil</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={user?.photoUrl} />
                <AvatarFallback className="text-lg">{user?.name?.charAt(0) ?? "?"}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-lg font-semibold">{user?.name}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Cargo / Role</p>
                <p className="font-medium mt-1">{user?.roles?.join(", ") || "—"}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">ID Analytics</p>
                <p className="font-medium">{user?.analyticsId ?? "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Minhas Permissões</CardTitle>
          </CardHeader>
          <CardContent>
            {isAdmin ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Shield className="h-4 w-4 text-primary" />
                <span>Admin possui acesso irrestrito a todas as funcionalidades.</span>
              </div>
            ) : Object.keys(grouped).length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma permissão configurada.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(grouped).map(([key, perms]) => (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      {getActionIcon(key)}
                      <span className="text-sm font-medium">{PERMISSAO_LABELS[key] || key}</span>
                    </div>
                    <div className="ml-6 space-y-1">
                      {(perms as any[]).map((p: any, i: number) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                          {ESCOPO_ICONS[p.escopo] || <Shield className="h-3 w-3" />}
                          <span>{ESCOPO_LABELS[p.escopo] || p.escopo}</span>
                          {p.relacao_tipo && p.relacao_tipo !== "none" && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              {p.relacao_tipo}
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
