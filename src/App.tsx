import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Metricas from "./pages/Metricas";
import Gerencial from "./pages/Gerencial";
import ComercialLeads from "./pages/ComercialLeads";
import ComercialCustos from "./pages/ComercialCustos";
import ComercialAtendimento from "./pages/ComercialAtendimento";
import SdrMetricas from "./pages/SdrMetricas";
import SdrDaily from "./pages/SdrDaily";
import CloserMetricas from "./pages/CloserMetricas";
import CloserDaily from "./pages/CloserDaily";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const RootRedirect = () => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to="/home" replace />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/home" element={<Home />} />
              <Route path="/metricas" element={<Metricas />} />
              <Route path="/metricas/gerencial" element={<Gerencial />} />
              <Route path="/metricas/gerencial/leads" element={<ComercialLeads />} />
              <Route path="/metricas/gerencial/custos" element={<ComercialCustos />} />
              <Route path="/metricas/gerencial/atendimento" element={<ComercialAtendimento />} />
              <Route path="/metricas/sdr/metricas" element={<SdrMetricas />} />
              <Route path="/metricas/sdr/daily" element={<SdrDaily />} />
              <Route path="/metricas/closer/metricas" element={<CloserMetricas />} />
              <Route path="/metricas/closer/daily" element={<CloserDaily />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
