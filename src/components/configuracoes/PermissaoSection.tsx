import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

interface Props {
  title: string;
  permissao: string;
  descricao: string;
  onEditPermissions: (permissao: string, title: string) => void;
}

export default function PermissaoSection({ title, permissao, descricao, onEditPermissions }: Props) {
  const [enabled, setEnabled] = useState(false);

  return (
    <Card>
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Switch
            checked={enabled}
            onCheckedChange={setEnabled}
          />
          <div className="min-w-0">
            <p className="text-sm font-medium">{title}</p>
            <p className="text-xs text-muted-foreground">{descricao}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEditPermissions(permissao, title)}
        >
          Editar Permissões
        </Button>
      </CardContent>
    </Card>
  );
}
