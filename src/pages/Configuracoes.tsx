import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissoes } from "@/hooks/usePermissoes";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import AdminLeadsSettings from "@/components/configuracoes/AdminLeadsSettings";
import AdminReunioesSettings from "@/components/configuracoes/AdminReunioesSettings";

export default function Configuracoes() {
  const { user } = useAuth();
  const { permissions, canAdminister, isAdmin } = usePermissoes();

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-sm text-muted-foreground">Gerencie seu perfil e configurações da plataforma</p>
      </div>

      <Tabs defaultValue="perfil">
        <TabsList>
          <TabsTrigger value="perfil">Perfil</TabsTrigger>
          {canAdminister && <TabsTrigger value="admin">Administração</TabsTrigger>}
        </TabsList>

        <TabsContent value="perfil" className="mt-4 space-y-4">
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
                  <div className="flex gap-1 mt-1">
                    {user?.roles?.map(r => <Badge key={r} variant="secondary">{r}</Badge>) ?? <span>—</span>}
                  </div>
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
              {permissions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {isAdmin ? "Admin possui acesso irrestrito a todas as funcionalidades." : "Nenhuma permissão configurada."}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {permissions.map((p: any, i: number) => (
                    <Badge key={i} variant="outline">{p.permissao}</Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {canAdminister && (
          <TabsContent value="admin" className="mt-4 space-y-4">
            <Tabs defaultValue="leads">
              <TabsList>
                <TabsTrigger value="leads">Leads</TabsTrigger>
                <TabsTrigger value="reunioes">Reuniões</TabsTrigger>
              </TabsList>
              <TabsContent value="leads" className="mt-4">
                <AdminLeadsSettings />
              </TabsContent>
              <TabsContent value="reunioes" className="mt-4">
                <AdminReunioesSettings />
              </TabsContent>
            </Tabs>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
