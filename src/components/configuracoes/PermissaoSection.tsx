import { Card, CardContent } from "@/components/ui/card";
import { ChevronRight } from "lucide-react";

interface Props {
  title: string;
  permissao: string;
  descricao: string;
  onEditPermissions: (permissao: string, title: string) => void;
}

export default function PermissaoSection({ title, permissao, descricao, onEditPermissions }: Props) {
  return (
    <Card
      className="cursor-pointer transition-colors hover:bg-muted/50"
      onClick={() => onEditPermissions(permissao, title)}
    >
      <CardContent className="p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{descricao}</p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </CardContent>
    </Card>
  );
}
