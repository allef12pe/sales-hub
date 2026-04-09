import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import PermissaoEditorModal from "./PermissaoEditorModal";

interface Props {
  title: string;
  permissao: string;
  descricao: string;
}

export default function PermissaoSection({ title, permissao, descricao }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  return (
    <>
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
            onClick={() => setEditorOpen(true)}
          >
            Editar Permissões
          </Button>
        </CardContent>
      </Card>

      <PermissaoEditorModal
        open={editorOpen}
        onOpenChange={setEditorOpen}
        permissao={permissao}
        title={title}
      />
    </>
  );
}
