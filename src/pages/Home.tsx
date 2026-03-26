import { useAuth } from "@/contexts/AuthContext";

const Home = () => {
  const { user } = useAuth();
  const isAdmin = user?.roles.includes("ADMIN");

  return (
    <div className="space-y-2">
      {isAdmin ? (
        <>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            ADMIN COMMAND CENTER
          </h1>
          <p className="text-muted-foreground">Visão Geral do Time</p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            Olá, {user?.name}!
          </h1>
          <p className="text-muted-foreground">Visão geral de performance</p>
        </>
      )}
    </div>
  );
};

export default Home;
