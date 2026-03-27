import { BarChart3 } from "lucide-react";

const CloserOportunidades = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
    <div className="p-4 rounded-full bg-muted">
      <BarChart3 className="h-10 w-10 text-muted-foreground" />
    </div>
    <h1 className="text-xl font-semibold text-foreground">Métricas de Oportunidades</h1>
    <p className="text-sm text-muted-foreground">Em breve esta página estará disponível.</p>
  </div>
);

export default CloserOportunidades;
