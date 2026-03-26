import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, LogOut } from "lucide-react";

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 space-y-6">
      <div className="flex items-center gap-2">
        <LayoutDashboard className="h-8 w-8 text-primary" />
        <span className="text-2xl font-bold text-primary tracking-wide">SALES HUB</span>
      </div>
      <div className="text-center space-y-1">
        <h1 className="text-xl font-semibold text-foreground">
          Bem-vindo, {user?.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Perfil: {user?.roles.join(", ")}
        </p>
      </div>
      <Button variant="outline" onClick={handleLogout} className="gap-2">
        <LogOut className="h-4 w-4" />
        Sair
      </Button>
    </div>
  );
};

export default Dashboard;
