import { useState } from "react";
import { Home, BarChart3, LogOut, User } from "lucide-react";
import { Separator } from "@/components/ui/separator";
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
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";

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
const CLOSER_ROLES = ["ADMIN", "CLOSER_LEADER"];

const menuBtnBase = "hover:bg-sidebar-accent/50 rounded-none";
const activeStyle = "text-sidebar-foreground font-bold border-l-2 border-primary";
const inactiveStyle = "text-muted-foreground font-normal";

function SubNavLink({ to, label }: { to: string; label: string }) {
  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton asChild className="p-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <NavLink
              to={to}
              className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
              activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
            >
              <span className="truncate">{label}</span>
            </NavLink>
          </TooltipTrigger>
          <TooltipContent side="right">{label}</TooltipContent>
        </Tooltip>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
}

function CollapsibleSection({
  label,
  isActive,
  navigateTo,
  children,
}: {
  label: string;
  isActive: boolean;
  navigateTo: string;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <Collapsible open={isActive}>
      <SidebarMenuSubItem>
        <CollapsibleTrigger asChild>
          <Tooltip>
            <TooltipTrigger asChild>
              <SidebarMenuSubButton
                className={cn(
                  "hover:bg-sidebar-accent/50 cursor-pointer rounded-none min-w-0 h-9 px-4 ml-4",
                  isActive ? activeStyle : inactiveStyle
                )}
                onClick={() => navigate(navigateTo)}
              >
                <span className="flex-1 truncate">{label}</span>
              </SidebarMenuSubButton>
            </TooltipTrigger>
            <TooltipContent side="right">{label}</TooltipContent>
          </Tooltip>
        </CollapsibleTrigger>
        <CollapsibleContent className="data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up overflow-hidden">
          <SidebarMenuSub className="ml-0 pl-0 border-l-0">
            {children}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuSubItem>
    </Collapsible>
  );
}

function PopoverLink({
  to,
  label,
  currentPath,
  onNavigate,
  indent = 0,
}: {
  to: string;
  label: string;
  currentPath: string;
  onNavigate: (path: string) => void;
  indent?: number;
}) {
  const isActive = currentPath === to || currentPath.startsWith(to + "/");
  return (
    <button
      onClick={() => onNavigate(to)}
      className={cn(
        "w-full text-left text-sm py-1.5 px-2 rounded-sm hover:bg-sidebar-accent/50 transition-colors",
        isActive ? "text-sidebar-foreground font-semibold" : "text-muted-foreground",
      )}
      style={{ paddingLeft: `${8 + indent * 12}px` }}
    >
      {label}
    </button>
  );
}

function PopoverSectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] uppercase tracking-widest text-muted-foreground px-2 pt-2 pb-1 block">
      {children}
    </span>
  );
}

function CollapsedComercialPopover({
  navigate,
  isComercialActive,
  showClosers,
  currentPath,
}: {
  navigate: (path: string) => void;
  isComercialActive: boolean;
  showClosers: boolean;
  currentPath: string;
}) {
  const [open, setOpen] = useState(false);

  const handleNavigate = (path: string) => {
    navigate(path);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <SidebarMenuButton
          className={cn(
            menuBtnBase,
            isComercialActive ? activeStyle : inactiveStyle
          )}
        >
          <BarChart3 className="h-4 w-4" />
        </SidebarMenuButton>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={8}
        className="w-56 p-2 bg-sidebar border-sidebar-border text-sidebar-foreground"
      >
        <PopoverSectionLabel>Comercial</PopoverSectionLabel>

        {/* Funil */}
        <PopoverLink to="/comercial/funil" label="Funil" currentPath={currentPath} onNavigate={handleNavigate} indent={1} />

        {/* Pré-Vendas */}
        <PopoverSectionLabel>Pré-Vendas</PopoverSectionLabel>
        <PopoverLink to="/comercial/prevendas/gerencial" label="Gerencial" currentPath={currentPath} onNavigate={handleNavigate} indent={1} />
        <PopoverLink to="/comercial/prevendas/gerencial/leads" label="Métricas de Leads" currentPath={currentPath} onNavigate={handleNavigate} indent={2} />
        <PopoverLink to="/comercial/prevendas/gerencial/atendimento" label="Métricas de Atendimento" currentPath={currentPath} onNavigate={handleNavigate} indent={2} />
        <PopoverLink to="/comercial/prevendas/gerencial/custos" label="Custos" currentPath={currentPath} onNavigate={handleNavigate} indent={2} />
        <PopoverLink to="/comercial/prevendas/gerencial/weekly" label="Weekly" currentPath={currentPath} onNavigate={handleNavigate} indent={2} />
        <PopoverLink to="/comercial/prevendas/individual" label="Individual" currentPath={currentPath} onNavigate={handleNavigate} indent={1} />

        {/* Closers */}
        {showClosers && (
          <>
            <PopoverSectionLabel>Closers</PopoverSectionLabel>
            <PopoverLink to="/comercial/closer/gerencial" label="Gerencial" currentPath={currentPath} onNavigate={handleNavigate} indent={1} />
            <PopoverLink to="/comercial/closer/gerencial/oportunidades" label="Métricas de Oportunidades" currentPath={currentPath} onNavigate={handleNavigate} indent={2} />
            <PopoverLink to="/comercial/closer/gerencial/follow" label="Métricas de Follow" currentPath={currentPath} onNavigate={handleNavigate} indent={2} />
            <PopoverLink to="/comercial/closer/gerencial/custos" label="Custos" currentPath={currentPath} onNavigate={handleNavigate} indent={2} />
            <PopoverLink to="/comercial/closer/gerencial/weekly" label="Weekly" currentPath={currentPath} onNavigate={handleNavigate} indent={2} />
            <PopoverLink to="/comercial/closer/individual" label="Individual" currentPath={currentPath} onNavigate={handleNavigate} indent={1} />
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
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

  const p = location.pathname;
  const isComercialActive = p.startsWith("/comercial");
  const isPreVendasActive = p.startsWith("/comercial/prevendas");
  const isPreVendasGerencialActive = p.startsWith("/comercial/prevendas/gerencial");
  const isPreVendasIndividualActive = p.startsWith("/comercial/prevendas/individual");
  const isCloserActive = p.startsWith("/comercial/closer");
  const isCloserGerencialActive = p.startsWith("/comercial/closer/gerencial");
  const isCloserIndividualActive = p.startsWith("/comercial/closer/individual");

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
          <Separator className="mt-2" />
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

                {/* Comercial */}
                {showDashboards && collapsed && (
                  <SidebarMenuItem>
                    <CollapsedComercialPopover
                      navigate={navigate}
                      isComercialActive={isComercialActive}
                      showClosers={hasRole(CLOSER_ROLES)}
                      currentPath={p}
                    />
                  </SidebarMenuItem>
                )}
                {showDashboards && !collapsed && (
                  <Collapsible open={isComercialActive} className="group/collapsible">
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          className={cn(
                            menuBtnBase,
                            isComercialActive ? activeStyle : inactiveStyle
                          )}
                          onClick={() => navigate("/comercial")}
                        >
                          <BarChart3 className="h-4 w-4" />
                          <span className="flex-1 truncate">Comercial</span>
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up overflow-hidden">
                        <SidebarMenuSub className="ml-0 pl-0 border-l-0">
                          {/* Funil */}
                          <SubNavLink to="/comercial/funil" label="Funil" />
                          <Collapsible open={isPreVendasActive}>
                            <SidebarMenuSubItem>
                              <CollapsibleTrigger asChild>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <SidebarMenuSubButton
                                      className={cn(
                                        "hover:bg-sidebar-accent/50 cursor-pointer rounded-none min-w-0 h-9 px-4 ml-2",
                                        isPreVendasActive ? activeStyle : inactiveStyle
                                      )}
                                      onClick={() => navigate("/comercial/prevendas")}
                                    >
                                      <span className="flex-1 truncate">Pré-Vendas</span>
                                    </SidebarMenuSubButton>
                                  </TooltipTrigger>
                                  <TooltipContent side="right">Pré-Vendas</TooltipContent>
                                </Tooltip>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up overflow-hidden">
                                <SidebarMenuSub className="ml-0 pl-0 border-l-0">
                                  <CollapsibleSection
                                    label="Gerencial"
                                    isActive={isPreVendasGerencialActive}
                                    navigateTo="/comercial/prevendas/gerencial"
                                  >
                                    <SubNavLink to="/comercial/prevendas/gerencial/leads" label="Métricas de Leads" />
                                    <SubNavLink to="/comercial/prevendas/gerencial/atendimento" label="Métricas de Atendimento" />
                                    <SubNavLink to="/comercial/prevendas/gerencial/custos" label="Custos" />
                                    <SubNavLink to="/comercial/prevendas/gerencial/weekly" label="Weekly" />
                                  </CollapsibleSection>

                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton asChild className="p-0">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <NavLink
                                            to="/comercial/prevendas/individual"
                                            className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                            activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                          >
                                            <span className="truncate">Individual</span>
                                          </NavLink>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">Individual</TooltipContent>
                                      </Tooltip>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                </SidebarMenuSub>
                              </CollapsibleContent>
                            </SidebarMenuSubItem>
                          </Collapsible>

                          {/* Closers */}
                          {hasRole(CLOSER_ROLES) && (
                            <Collapsible open={isCloserActive}>
                              <SidebarMenuSubItem>
                                <CollapsibleTrigger asChild>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <SidebarMenuSubButton
                                        className={cn(
                                          "hover:bg-sidebar-accent/50 cursor-pointer rounded-none min-w-0 h-9 px-4 ml-2",
                                          isCloserActive ? activeStyle : inactiveStyle
                                        )}
                                        onClick={() => navigate("/comercial/closer")}
                                      >
                                        <span className="flex-1 truncate">Closers</span>
                                      </SidebarMenuSubButton>
                                    </TooltipTrigger>
                                    <TooltipContent side="right">Closers</TooltipContent>
                                  </Tooltip>
                                </CollapsibleTrigger>
                                <CollapsibleContent className="data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up overflow-hidden">
                                  <SidebarMenuSub className="ml-0 pl-0 border-l-0">
                                    <CollapsibleSection
                                      label="Gerencial"
                                      isActive={isCloserGerencialActive}
                                      navigateTo="/comercial/closer/gerencial"
                                    >
                                      <SubNavLink to="/comercial/closer/gerencial/oportunidades" label="Métricas de Oportunidades" />
                                      <SubNavLink to="/comercial/closer/gerencial/follow" label="Métricas de Follow" />
                                      <SubNavLink to="/comercial/closer/gerencial/custos" label="Custos" />
                                      <SubNavLink to="/comercial/closer/gerencial/weekly" label="Weekly" />
                                    </CollapsibleSection>

                                    <SidebarMenuSubItem>
                                      <SidebarMenuSubButton asChild className="p-0">
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <NavLink
                                              to="/comercial/closer/individual"
                                              className="hover:bg-sidebar-accent/50 min-w-0 w-full h-9 px-4 ml-4 flex items-center font-normal text-muted-foreground"
                                              activeClassName="text-sidebar-foreground font-bold border-l-2 border-primary rounded-none"
                                            >
                                              <span className="truncate">Individual</span>
                                            </NavLink>
                                          </TooltipTrigger>
                                          <TooltipContent side="right">Individual</TooltipContent>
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
          <Separator className="mb-1" />
          <SidebarMenu>
            <SidebarMenuItem>
              <Popover>
                <PopoverTrigger asChild>
                  <SidebarMenuButton className="hover:bg-sidebar-accent/50 text-muted-foreground rounded-lg">
                    <User className="h-4 w-4" />
                    {!collapsed && <span className="truncate">Perfil</span>}
                  </SidebarMenuButton>
                </PopoverTrigger>
                <PopoverContent side="top" align="start" sideOffset={8} className="w-40 p-1 bg-sidebar border-sidebar-border">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 text-sm text-muted-foreground hover:bg-sidebar-accent/50 rounded-md px-2 py-1.5 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sair
                  </button>
                </PopoverContent>
              </Popover>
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
