import { Home, BarChart3, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { NavLink } from "@/components/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import logoFull from "@/assets/logo-full.png";
import logoIcon from "@/assets/logo-icon.png";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const DASHBOARD_ROLES = ["ADMIN", "SDR_LEADER", "CLOSER_LEADER", "GROWTH_LEADER"];
const SDR_ROLES = ["ADMIN", "SDR_LEADER"];
const CLOSER_ROLES = ["ADMIN", "CLOSER_LEADER"];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const hasRole = (roles: string[]) =>
    user?.roles.some((r) => roles.includes(r)) ?? false;

  const showDashboards = hasRole(DASHBOARD_ROLES);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const isDashboardActive = location.pathname.startsWith("/metricas");
  const isComercialActive = location.pathname.startsWith("/metricas/gerencial");
  const isSdrActive = location.pathname.startsWith("/metricas/sdr");
  const isCloserActive = location.pathname.startsWith("/metricas/closer");

  return (
    <TooltipProvider delayDuration={300}>
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-4">
          <div className="flex items-center justify-center">
            {collapsed ? (
              <img src={logoIcon} alt="12P" className="h-7 w-7 object-contain" />
            ) : (
              <img src={logoFull} alt="12P" className="h-8 object-contain" />
            )}
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {/* Home */}
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to="/home"
                      end
                      className="hover:bg-sidebar-accent/50"
                      activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                    >
                      <Home className="h-4 w-4" />
                      {!collapsed && <span className="truncate">Home</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>

                {/* Métricas */}
                {showDashboards && (
                  <Collapsible
                    open={isDashboardActive}
                    className="group/collapsible"
                  >
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          className={cn(
                            "hover:bg-sidebar-accent/50 rounded-none",
                            isDashboardActive
                              ? "text-sidebar-foreground font-bold border-l-2 border-primary"
                              : "text-muted-foreground font-normal"
                          )}
                          onClick={() => navigate("/metricas")}
                        >
                          <BarChart3 className="h-4 w-4" />
                          {!collapsed && <span className="flex-1 truncate">Métricas</span>}
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up overflow-hidden">
                        <SidebarMenuSub className="ml-0 pl-0 border-l-0">
                          <Collapsible
                            open={isComercialActive}
                            className="group/comercial"
                          >
                            <SidebarMenuSubItem>
                              <CollapsibleTrigger asChild>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <SidebarMenuSubButton
                                      className={cn(
                                        "hover:bg-sidebar-accent/50 cursor-pointer rounded-none min-w-0 h-9 px-4 ml-2",
                                        isComercialActive
                                          ? "text-sidebar-foreground font-bold border-l-2 border-primary"
                                          : "text-muted-foreground font-normal"
                                      )}
                                      onClick={() => navigate("/metricas/gerencial")}
                                    >
                                      <span className="flex-1 truncate">Gerencial</span>
                                    </SidebarMenuSubButton>
                                  </TooltipTrigger>
                                  <TooltipContent side="right">Gerencial</TooltipContent>
                                </Tooltip>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up overflow-hidden">
                                <SidebarMenuSub className="ml-0 pl-0 border-l-0">
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton asChild className="p-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <NavLink
                                            to="/metricas/gerencial/leads"
                                             className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                            activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                          >
                                            <span className="truncate">Métricas de Leads</span>
                                          </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">Métricas de Leads</TooltipContent>
                                      </Tooltip>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton asChild className="p-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <NavLink
                                            to="/metricas/gerencial/custos"
                                             className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                            activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                          >
                                            <span className="truncate">Métricas de Custos</span>
                                          </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">Métricas de Custos</TooltipContent>
                                      </Tooltip>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton asChild className="p-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <NavLink
                                            to="/metricas/gerencial/atendimento"
                                            className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                            activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                          >
                                            <span className="truncate">Métricas de Atendimento</span>
                                          </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">Métricas de Atendimento</TooltipContent>
                                      </Tooltip>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                </SidebarMenuSub>
                              </CollapsibleContent>
                            </SidebarMenuSubItem>
                          </Collapsible>
                          {hasRole(SDR_ROLES) && (
                          <Collapsible
                            open={isSdrActive}
                            className="group/sdr"
                          >
                            <SidebarMenuSubItem>
                              <CollapsibleTrigger asChild>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <SidebarMenuSubButton
                                      className={cn(
                                        "hover:bg-sidebar-accent/50 cursor-pointer rounded-none min-w-0 h-9 px-4 ml-2",
                                        isSdrActive
                                          ? "text-sidebar-foreground font-bold border-l-2 border-primary"
                                          : "text-muted-foreground font-normal"
                                      )}
                                      onClick={() => navigate("/metricas/sdr/metricas")}
                                    >
                                      <span className="flex-1 truncate">SDR</span>
                                    </SidebarMenuSubButton>
                                  </TooltipTrigger>
                                  <TooltipContent side="right">SDR</TooltipContent>
                                </Tooltip>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up overflow-hidden">
                                <SidebarMenuSub className="ml-0 pl-0 border-l-0">
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton asChild className="p-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <NavLink
                                            to="/metricas/sdr/metricas"
                                            className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                            activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                          >
                                            <span className="truncate">Métricas dos SDRs</span>
                                          </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">Métricas dos SDRs</TooltipContent>
                                      </Tooltip>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton asChild className="p-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <NavLink
                                            to="/metricas/sdr/daily"
                                            className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                            activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                          >
                                            <span className="truncate">Daily</span>
                                          </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">Daily</TooltipContent>
                                      </Tooltip>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                </SidebarMenuSub>
                              </CollapsibleContent>
                            </SidebarMenuSubItem>
                          </Collapsible>
                          )}
                          {hasRole(CLOSER_ROLES) && (
                          <Collapsible
                            open={isCloserActive}
                            className="group/closer"
                          >
                            <SidebarMenuSubItem>
                              <CollapsibleTrigger asChild>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <SidebarMenuSubButton
                                      className={cn(
                                        "hover:bg-sidebar-accent/50 cursor-pointer rounded-none min-w-0 h-9 px-4 ml-2",
                                        isCloserActive
                                          ? "text-sidebar-foreground font-bold border-l-2 border-primary"
                                          : "text-muted-foreground font-normal"
                                      )}
                                      onClick={() => navigate("/metricas/closer/metricas")}
                                    >
                                      <span className="flex-1 truncate">Closer</span>
                                    </SidebarMenuSubButton>
                                  </TooltipTrigger>
                                  <TooltipContent side="right">Closer</TooltipContent>
                                </Tooltip>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up overflow-hidden">
                                <SidebarMenuSub className="ml-0 pl-0 border-l-0">
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton asChild className="p-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <NavLink
                                            to="/metricas/closer/metricas"
                                            className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                            activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                          >
                                            <span className="truncate">Métricas dos Closers</span>
                                          </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">Métricas dos Closers</TooltipContent>
                                      </Tooltip>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton asChild className="p-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <NavLink
                                            to="/metricas/closer/daily"
                                            className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                            activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                          >
                                            <span className="truncate">Daily</span>
                                          </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">Daily</TooltipContent>
                                      </Tooltip>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                </SidebarMenuSub>
                              </CollapsibleContent>
                            </SidebarMenuSubItem>
                          </Collapsible>
                          )}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="p-2 space-y-1">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                className="hover:bg-sidebar-accent/50 text-muted-foreground"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                {!collapsed && <span className="truncate">Sair</span>}
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <div className="flex justify-center pt-1">
            <SidebarTrigger />
          </div>
        </SidebarFooter>
      </Sidebar>
    </TooltipProvider>
  );
}
