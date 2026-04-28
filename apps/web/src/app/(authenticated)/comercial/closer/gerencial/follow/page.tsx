import { Construction } from "lucide-react";

export default function CloserFollowPage() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center gap-3">
      <Construction className="h-10 w-10 text-muted-foreground" />
      <h2 className="text-lg font-semibold">Em construção</h2>
      <p className="text-sm text-muted-foreground max-w-xs">
        Métricas de follow dos closers estarão disponíveis em breve.
      </p>
    </div>
  );
}
