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
import ComercialFunil from "./pages/ComercialFunil";
import ComercialAtendimento from "./pages/ComercialAtendimento";
import SdrDaily from "./pages/SdrDaily";
import CloserDaily from "./pages/CloserDaily";
import PreVendasGerencial from "./pages/PreVendasGerencial";
import PreVendasIndividual from "./pages/PreVendasIndividual";
import CloserGerencial from "./pages/CloserGerencial";
import CloserOportunidades from "./pages/CloserOportunidades";
import CloserFollow from "./pages/CloserFollow";
import CloserCustos from "./pages/CloserCustos";
import CloserIndividual from "./pages/CloserIndividual";
import SdrIndividualDetail from "./pages/SdrIndividualDetail";
import Reunioes from "./pages/Reunioes";
import Leads from "./pages/Leads";
import ReuniaoRealizada from "./pages/ReuniaoRealizada";
import ReuniaoRealizadaHistory from "./pages/ReuniaoRealizadaHistory";
import ReuniaoRealizadaDetail from "./pages/ReuniaoRealizadaDetail";
import ReuniaoRealizadaHistoryIndicacao from "./pages/ReuniaoRealizadaHistoryIndicacao";
import Configuracoes from "./pages/Configuracoes";
import Vendas from "./pages/Vendas";
import ConfiguracoesPerfil from "./pages/ConfiguracoesPerfil";
import ConfiguracoesAtividadesAdministrativas from "./pages/ConfiguracoesAtividadesAdministrativas";
import ConfiguracoesPermissoes from "./pages/ConfiguracoesPermissoes";
import ConfiguracoesPermissoesLeads from "./pages/ConfiguracoesPermissoesLeads";
import ConfiguracoesPermissoesReunioes from "./pages/ConfiguracoesPermissoesReunioes";
import ConfiguracoesPermissoesVendas from "./pages/ConfiguracoesPermissoesVendas";
import AdminFunil from "./pages/AdminFunil";
import AdminSegmentos from "./pages/AdminSegmentos";
import AdminUsuarios from "./pages/AdminUsuarios";
import AdminTimes from "./pages/AdminTimes";
import AdminPermissoes from "./pages/AdminPermissoes";
import AdminFuncoes from "./pages/AdminFuncoes";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const RootRedirect = () => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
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
              <Route path="/comercial" element={<Metricas />} />
              <Route path="/comercial/prevendas" element={<Gerencial />} />
              <Route path="/comercial/prevendas/gerencial" element={<PreVendasGerencial />} />
              <Route path="/comercial/prevendas/gerencial/leads" element={<ComercialLeads />} />
              <Route path="/comercial/prevendas/gerencial/custos" element={<ComercialCustos />} />
              <Route path="/comercial/funil" element={<ComercialFunil />} />
              <Route path="/comercial/prevendas/gerencial/atendimento" element={<ComercialAtendimento />} />
              <Route path="/comercial/prevendas/gerencial/weekly" element={<SdrDaily />} />
              <Route path="/comercial/prevendas/individual" element={<PreVendasIndividual />} />
              <Route path="/comercial/prevendas/individual/:id" element={<SdrIndividualDetail />} />
              <Route path="/comercial/closer" element={<CloserGerencial />} />
              <Route path="/comercial/closer/gerencial" element={<CloserGerencial />} />
              <Route path="/comercial/closer/gerencial/oportunidades" element={<CloserOportunidades />} />
              <Route path="/comercial/closer/gerencial/follow" element={<CloserFollow />} />
              <Route path="/comercial/closer/gerencial/custos" element={<CloserCustos />} />
              <Route path="/comercial/closer/gerencial/weekly" element={<CloserDaily />} />
              <Route path="/comercial/closer/individual" element={<CloserIndividual />} />
              <Route path="/reunioes" element={<Reunioes />} />
              <Route path="/reuniao-realizada" element={<ReuniaoRealizada />} />
              <Route path="/reuniao-realizada/history" element={<ReuniaoRealizadaHistory />} />
              <Route path="/reuniao-realizada/history/:id" element={<ReuniaoRealizadaDetail />} />
              <Route path="/reuniao-realizada/history-indicacao" element={<ReuniaoRealizadaHistoryIndicacao />} />
              <Route path="/leads/:leadNumber" element={<Leads />} />
              <Route path="/leads" element={<Leads />} />
              <Route path="/vendas" element={<Vendas />} />
              <Route path="/vendas/:vendaId" element={<Vendas />} />
              <Route path="/configuracoes" element={<Configuracoes />}>
                <Route index element={<ConfiguracoesPerfil />} />
                <Route path="perfil" element={<ConfiguracoesPerfil />} />
                <Route path="atividades-administrativas" element={<ConfiguracoesAtividadesAdministrativas />} />
                <Route path="admin/funil" element={<AdminFunil />} />
                <Route path="admin/segmentos" element={<AdminSegmentos />} />
                <Route path="admin/usuarios" element={<AdminUsuarios />} />
                <Route path="admin/times" element={<AdminTimes />} />
                <Route path="admin/funcoes" element={<AdminFuncoes />} />
                <Route path="permissoes" element={<ConfiguracoesPermissoes />}>
                  <Route index element={<ConfiguracoesPermissoesLeads />} />
                  <Route path="leads" element={<ConfiguracoesPermissoesLeads />} />
                  <Route path="reunioes" element={<ConfiguracoesPermissoesReunioes />} />
                  <Route path="vendas" element={<ConfiguracoesPermissoesVendas />} />
                  <Route path="admin" element={<AdminPermissoes />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
