import { Construction } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";

export default function PreVendasGerencialPage() {
  return (
    <Card className="bg-card">
      <CardContent className="py-20 flex flex-col items-center gap-3 text-center text-muted-foreground">
        <Construction className="h-8 w-8 opacity-40" />
        <p className="text-sm font-medium">Em desenvolvimento</p>
        <p className="text-xs">Esta seção estará disponível em breve.</p>
      </CardContent>
    </Card>
  );
}
