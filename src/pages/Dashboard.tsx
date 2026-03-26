import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 space-y-6">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary">
        <span className="text-primary-foreground font-bold text-xl">S</span>
      </div>
      <div className="text-center space-y-1">
        <h1 className="text-xl font-semibold text-foreground">
          Welcome, {user?.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Role: {user?.roles.join(", ")}
        </p>
      </div>
      <button
        onClick={handleLogout}
        className="h-10 px-6 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-accent transition-colors"
      >
        Sign out
      </button>
    </div>
  );
};

export default Dashboard;
