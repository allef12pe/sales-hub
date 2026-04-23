import { useState } from "react";
import { Home, BarChart3, LogOut, User, ChevronDown, Menu, X, PanelLeftClose, PanelLeft, Check, CalendarDays, Users, Settings, FileText, DollarSign } from "lucide-react";
import { usePermissoes } from "@/hooks/usePermissoes";

type PanelMode = "expanded" | "collapsed" | "hover";
import { cn } from "@/lib/utils";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

const DASHBOARD_ROLES = ["ADMIN", "SDR_LEADER", "CLOSER_LEADER", "GROWTH_LEADER"];
const CLOSER_ROLES = ["ADMIN", "CLOSER_LEADER"];

/* ── Leaf nav item (no children) ── */
function LeafItem({
  to,
  label,
  currentPath,
  onNavigate,
  className,
}: {
  to: string;
  label: string;
  currentPath: string;
  onNavigate: (path: string) => void;
  className?: string;
}) {
  const isActive = currentPath === to || currentPath.startsWith(to + "/");
  return (
    <button
      onClick={() => onNavigate(to)}
      className={cn(
        "w-full text-left text-sm py-2 px-3 transition-colors border-l-2",
        isActive
          ? "border-primary text-sidebar-foreground font-bold"
          : "border-muted-foreground/20 text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
        className
      )}
    >
      {label}
    </button>
  );
}

/* ── Parent nav item (has children, collapsible) ── */
function ParentItem({
  label,
  isActive,
  navigateTo,
  onNavigate,
  children,
  className,
}: {
  label: string;
  isActive: boolean;
  navigateTo: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Collapsible open={isActive}>
      <CollapsibleTrigger asChild>
        <button
          onClick={() => onNavigate(navigateTo)}
          className={cn(
            "w-full flex items-center justify-between text-sm py-2 px-3 rounded-sm transition-colors",
            isActive
              ? "bg-primary/90 text-primary-foreground font-bold opacity-100"
              : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
            className
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
              isActive ? "rotate-180" : "rotate-0"
            )}
          />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up">
        <div className="ml-3 mt-0.5 space-y-0.5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/* ── Secondary Panel (Comercial tree) ── */
function SecondaryPanel({
  currentPath,
  onNavigate,
  showClosers,
  panelMode,
  onSetMode,
  hovered,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
  showClosers: boolean;
  panelMode: PanelMode;
  onSetMode: (mode: PanelMode) => void;
  hovered: boolean;
}) {
  const isPreVendasActive = currentPath.startsWith("/comercial/prevendas");
  const isPreVendasGerencialActive = currentPath.startsWith("/comercial/prevendas/gerencial");
  const isCloserActive = currentPath.startsWith("/comercial/closer");
  const isCloserGerencialActive = currentPath.startsWith("/comercial/closer/gerencial");

  const isExpanded =
    panelMode === "expanded" || (panelMode === "hover" && hovered);

  const modeOptions: { value: PanelMode; label: string }[] = [
    { value: "expanded", label: "Expandido" },
    { value: "collapsed", label: "Colapsado" },
    { value: "hover", label: "Expandir ao passar o mouse" },
  ];

  return (
    <div
      className={cn(
        "bg-sidebar border-r border-sidebar-border flex flex-col h-full transition-all duration-200 overflow-hidden",
        isExpanded ? "w-56" : "w-10"
      )}
    >
      {/* Header */}
      <div className={cn("p-4 pb-2 flex items-center", isExpanded ? "justify-between" : "justify-center")}>
        {isExpanded && (
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Comercial
          </h2>
        )}
        <Popover>
          <PopoverTrigger asChild>
            <button
              className="h-6 w-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
            >
              {isExpanded ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeft className="h-3.5 w-3.5" />}
            </button>
          </PopoverTrigger>
          <PopoverContent side="right" align="start" sideOffset={8} className="w-52 p-1 bg-sidebar border-sidebar-border">
            {modeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => onSetMode(opt.value)}
                className="w-full flex items-center gap-2 text-sm text-muted-foreground hover:bg-sidebar-accent/50 rounded-md px-2 py-1.5 transition-colors"
              >
                <Check className={cn("h-3.5 w-3.5 shrink-0", panelMode === opt.value ? "opacity-100" : "opacity-0")} />
                {opt.label}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>
      {isExpanded && (
        <>
          <Separator className="mb-2" />
          <nav className="flex-1 overflow-y-auto px-2 space-y-1">
            <LeafItem to="/comercial/funil" label="Funil" currentPath={currentPath} onNavigate={onNavigate} />
            <ParentItem
              label="Pré-Vendas"
              isActive={isPreVendasActive}
              navigateTo="/comercial/prevendas"
              onNavigate={onNavigate}
            >
              <ParentItem
                label="Gerencial"
                isActive={isPreVendasGerencialActive}
                navigateTo="/comercial/prevendas/gerencial"
                onNavigate={onNavigate}
              >
                <LeafItem to="/comercial/prevendas/gerencial/leads" label="Métricas de Leads" currentPath={currentPath} onNavigate={onNavigate} />
                <LeafItem to="/comercial/prevendas/gerencial/atendimento" label="Métricas de Atendimento" currentPath={currentPath} onNavigate={onNavigate} />
                <LeafItem to="/comercial/prevendas/gerencial/custos" label="Custos" currentPath={currentPath} onNavigate={onNavigate} />
                <LeafItem to="/comercial/prevendas/gerencial/weekly" label="Weekly" currentPath={currentPath} onNavigate={onNavigate} />
              </ParentItem>
              <LeafItem to="/comercial/prevendas/individual" label="Individual" currentPath={currentPath} onNavigate={onNavigate} />
            </ParentItem>
            {showClosers && (
              <ParentItem
                label="Closers"
                isActive={isCloserActive}
                navigateTo="/comercial/closer"
                onNavigate={onNavigate}
              >
                <ParentItem
                  label="Gerencial"
                  isActive={isCloserGerencialActive}
                  navigateTo="/comercial/closer/gerencial"
                  onNavigate={onNavigate}
                >
                  <LeafItem to="/comercial/closer/gerencial/oportunidades" label="Métricas de Oportunidades" currentPath={currentPath} onNavigate={onNavigate} />
                  <LeafItem to="/comercial/closer/gerencial/follow" label="Métricas de Follow" currentPath={currentPath} onNavigate={onNavigate} />
                  <LeafItem to="/comercial/closer/gerencial/custos" label="Custos" currentPath={currentPath} onNavigate={onNavigate} />
                  <LeafItem to="/comercial/closer/gerencial/weekly" label="Weekly" currentPath={currentPath} onNavigate={onNavigate} />
                </ParentItem>
                <LeafItem to="/comercial/closer/individual" label="Individual" currentPath={currentPath} onNavigate={onNavigate} />
              </ParentItem>
            )}
          </nav>
        </>
      )}
    </div>
  );
}

/* ── Secondary Panel (Configurações tree) ── */
function ConfiguracoesPanel({
  currentPath,
  onNavigate,
  canAdminister,
  isAdmin,
  panelMode,
  onSetMode,
  hovered,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
  canAdminister: boolean;
  isAdmin: boolean;
  panelMode: PanelMode;
  onSetMode: (mode: PanelMode) => void;
  hovered: boolean;
}) {
  const isAdminActive = currentPath.startsWith("/configuracoes/admin");
  const isPermissoesActive = currentPath.startsWith("/configuracoes/permissoes");
  const isAtividadesAdministrativasActive = currentPath.startsWith("/configuracoes/atividades-administrativas");
  const isExpanded = panelMode === "expanded" || (panelMode === "hover" && hovered);

  const modeOptions: { value: PanelMode; label: string }[] = [
    { value: "expanded", label: "Expandido" },
    { value: "collapsed", label: "Colapsado" },
    { value: "hover", label: "Expandir ao passar o mouse" },
  ];

  return (
    <div
      className={cn(
        "bg-sidebar border-r border-sidebar-border flex flex-col h-full transition-all duration-200 overflow-hidden",
        isExpanded ? "w-56" : "w-10"
      )}
    >
      <div className={cn("p-4 pb-2 flex items-center", isExpanded ? "justify-between" : "justify-center")}>
        {isExpanded && (
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Configurações
          </h2>
        )}
        <Popover>
          <PopoverTrigger asChild>
            <button className="h-6 w-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors">
              {isExpanded ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeft className="h-3.5 w-3.5" />}
            </button>
          </PopoverTrigger>
          <PopoverContent side="right" align="start" sideOffset={8} className="w-52 p-1 bg-sidebar border-sidebar-border">
            {modeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => onSetMode(opt.value)}
                className="w-full flex items-center gap-2 text-sm text-muted-foreground hover:bg-sidebar-accent/50 rounded-md px-2 py-1.5 transition-colors"
              >
                <Check className={cn("h-3.5 w-3.5 shrink-0", panelMode === opt.value ? "opacity-100" : "opacity-0")} />
                {opt.label}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>
      {isExpanded && (
        <>
          <Separator className="mb-2" />
          <nav className="flex-1 overflow-y-auto px-2 space-y-1">
            <LeafItem to="/configuracoes/perfil" label="Perfil" currentPath={currentPath} onNavigate={onNavigate} />
            {canAdminister && (
              <>
                <ParentItem
                  label="Administração"
                  isActive={isAdminActive || isPermissoesActive || isAtividadesAdministrativasActive}
                  navigateTo="/configuracoes/admin/funil"
                  onNavigate={onNavigate}
                >
                  <LeafItem to="/configuracoes/admin/funil" label="Funil" currentPath={currentPath} onNavigate={onNavigate} />
                  <LeafItem to="/configuracoes/admin/segmentos" label="Segmentos" currentPath={currentPath} onNavigate={onNavigate} />
                  <LeafItem to="/configuracoes/admin/usuarios" label="Usuários" currentPath={currentPath} onNavigate={onNavigate} />
                  <LeafItem to="/configuracoes/admin/times" label="Times" currentPath={currentPath} onNavigate={onNavigate} />
                  <LeafItem to="/configuracoes/admin/funcoes" label="Funções" currentPath={currentPath} onNavigate={onNavigate} />
                  {isAdmin && (
                    <LeafItem
                      to="/configuracoes/atividades-administrativas"
                      label="Atividades administrativas"
                      currentPath={currentPath}
                      onNavigate={onNavigate}
                    />
                  )}
                  <ParentItem
                    label="Permissões"
                    isActive={isPermissoesActive}
                    navigateTo="/configuracoes/permissoes"
                    onNavigate={onNavigate}
                  >
                    <LeafItem to="/configuracoes/permissoes/leads" label="Leads" currentPath={currentPath} onNavigate={onNavigate} />
                    <LeafItem to="/configuracoes/permissoes/reunioes" label="Reuniões" currentPath={currentPath} onNavigate={onNavigate} />
                    <LeafItem to="/configuracoes/permissoes/vendas" label="Vendas" currentPath={currentPath} onNavigate={onNavigate} />
                    <LeafItem to="/configuracoes/permissoes/admin" label="Administração" currentPath={currentPath} onNavigate={onNavigate} />
                  </ParentItem>
                </ParentItem>
              </>
            )}
          </nav>
        </>
      )}
    </div>
  );
}

/* ── Icon Rail ── */
function IconRail({
  activeSection,
  onSectionClick,
  onHomeClick,
  onLogout,
  showDashboards,
  isComercialActive,
  isConfiguracoesActive,
  isReunioesActive,
  isLeadsActive,
  isReuniaoRealizadaActive,
  isVendasActive,
}: {
  activeSection: string | null;
  onSectionClick: (section: string) => void;
  onHomeClick: () => void;
  onLogout: () => void;
  showDashboards: boolean;
  isComercialActive: boolean;
  isConfiguracoesActive: boolean;
  isReunioesActive: boolean;
  isLeadsActive: boolean;
  isReuniaoRealizadaActive: boolean;
  isVendasActive: boolean;
}) {
  return (
    <div className="w-14 bg-sidebar border-r border-sidebar-border flex flex-col items-center py-3 h-full shrink-0">
      {/* Logo */}
      <div className="mb-4">
        <img src={logoIcon} alt="12P" className="h-7 w-7 object-contain" />
      </div>
      <Separator className="w-8 mb-3" />

      {/* Nav icons */}
      <div className="flex-1 flex flex-col items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onHomeClick}
              className={cn(
                "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
              !isComercialActive && !isConfiguracoesActive && !isReunioesActive && !isLeadsActive && !isReuniaoRealizadaActive && !isVendasActive
                ? "bg-sidebar-accent text-sidebar-foreground"
                : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <Home className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Home</TooltipContent>
        </Tooltip>

        {showDashboards && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => onSectionClick("comercial")}
                className={cn(
                  "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
                  isComercialActive
                    ? "bg-sidebar-accent text-sidebar-foreground"
                    : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                )}
              >
                <BarChart3 className="h-5 w-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Comercial</TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => onSectionClick("reunioes")}
              className={cn(
                "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
                isReunioesActive
                  ? "bg-sidebar-accent text-sidebar-foreground"
                  : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <CalendarDays className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Reuniões</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => onSectionClick("leads")}
              className={cn(
                "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
                isLeadsActive
                  ? "bg-sidebar-accent text-sidebar-foreground"
                  : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <Users className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Leads</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => onSectionClick("reuniao-realizada")}
              className={cn(
                "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
                isReuniaoRealizadaActive
                  ? "bg-sidebar-accent text-sidebar-foreground"
                  : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <FileText className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Reunião Realizada</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => onSectionClick("vendas")}
              className={cn(
                "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
                isVendasActive
                  ? "bg-sidebar-accent text-sidebar-foreground"
                  : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <DollarSign className="h-5 w-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Vendas</TooltipContent>
        </Tooltip>
      </div>

      {/* Footer */}
      <Separator className="w-8 mb-2" />
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => onSectionClick("configuracoes")}
            className={cn(
              "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
              isConfiguracoesActive
                ? "bg-sidebar-accent text-sidebar-foreground"
                : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
            )}
          >
            <Settings className="h-5 w-5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">Configurações</TooltipContent>
      </Tooltip>
      <Popover>
        <PopoverTrigger asChild>
          <button className="h-10 w-10 flex items-center justify-center rounded-md text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors">
            <User className="h-5 w-5" />
          </button>
        </PopoverTrigger>
        <PopoverContent side="right" align="end" sideOffset={8} className="w-40 p-1 bg-sidebar border-sidebar-border">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 text-sm text-muted-foreground hover:bg-sidebar-accent/50 rounded-md px-2 py-1.5 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/* ── Mobile Navigation ── */
function MobileNav({
  currentPath,
  onNavigate,
  showDashboards,
  showClosers,
  onLogout,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
  showDashboards: boolean;
  showClosers: boolean;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const handleNav = (path: string) => {
    onNavigate(path);
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="fixed top-3 left-3 z-50 md:hidden h-9 w-9 rounded-md bg-background/80 backdrop-blur-sm border border-border shadow-sm flex items-center justify-center">
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 bg-sidebar p-0 border-sidebar-border">
        <div className="p-4 flex items-center gap-2">
          <img src={logoIcon} alt="12P" className="h-7 w-7 object-contain" />
          <span className="font-semibold text-sidebar-foreground">12P</span>
        </div>
        <Separator />
        <nav className="p-2 space-y-1">
          <LeafItem to="/home" label="Home" currentPath={currentPath} onNavigate={handleNav} />
          {showDashboards && (
            <>
              <Separator className="my-2" />
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground px-3 py-1">Comercial</p>
              <SecondaryPanel currentPath={currentPath} onNavigate={handleNav} showClosers={showClosers} panelMode="expanded" onSetMode={() => {}} hovered={false} />
            </>
          )}
          <Separator className="my-2" />
          <LeafItem to="/reunioes" label="Reuniões" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem to="/leads" label="Leads" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem to="/reuniao-realizada" label="Reunião Realizada" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem to="/vendas" label="Vendas" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem to="/configuracoes" label="Configurações" currentPath={currentPath} onNavigate={handleNav} />
        </nav>
        <div className="absolute bottom-4 left-0 right-0 px-2">
          <Separator className="mb-2" />
          <button
            onClick={() => { onLogout(); setOpen(false); }}
            className="w-full flex items-center gap-2 text-sm text-muted-foreground hover:bg-sidebar-accent/50 rounded-md px-3 py-2 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ── Main AppSidebar Export ── */
export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [panelMode, setPanelMode] = useState<PanelMode>("hover");
  const [sidebarHovered, setSidebarHovered] = useState(false);

  const p = location.pathname;
  const isComercialActive = p.startsWith("/comercial");
  const isConfiguracoesActive = p.startsWith("/configuracoes");
  const isReunioesActive = p.startsWith("/reunioes");
  const isLeadsActive = p.startsWith("/leads");
  const isReuniaoRealizadaActive = p.startsWith("/reuniao-realizada");
  const isVendasActive = p.startsWith("/vendas");

  const { canAdminister, isAdmin } = usePermissoes();

  const hasRole = (roles: string[]) =>
    user?.roles.some((r) => roles.includes(r)) ?? false;
  const showDashboards = hasRole(DASHBOARD_ROLES);
  const showClosers = hasRole(CLOSER_ROLES);

  const showComercialSecondary = isComercialActive && showDashboards;
  const showConfiguracoesSecondary = isConfiguracoesActive;

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const handleHomeClick = () => {
    setActiveSection(null);
    navigate("/home");
  };

  const handleSectionClick = (section: string) => {
    if (section === "reunioes") {
      setActiveSection("reunioes");
      navigate("/reunioes");
    } else if (section === "reuniao-realizada") {
      setActiveSection("reuniao-realizada");
      navigate("/reuniao-realizada");
    } else if (section === "leads") {
      setActiveSection("leads");
      navigate("/leads");
    } else if (section === "vendas") {
      setActiveSection("vendas");
      navigate("/vendas");
    } else if (section === "configuracoes") {
      setActiveSection("configuracoes");
      navigate("/configuracoes/perfil");
    } else if (activeSection === section && !isComercialActive) {
      setActiveSection(null);
    } else {
      setActiveSection(section);
      if (!isComercialActive) {
        navigate("/comercial/funil");
      }
    }
  };

  const handleNavigate = (path: string) => {
    navigate(path);
  };

  return (
    <TooltipProvider delayDuration={300}>
      {/* Desktop */}
      <div
        className="hidden md:flex h-screen sticky top-0"
        onMouseEnter={() => panelMode === "hover" && setSidebarHovered(true)}
        onMouseLeave={() => panelMode === "hover" && setSidebarHovered(false)}
      >
        <IconRail
          activeSection={activeSection}
          onSectionClick={handleSectionClick}
          onHomeClick={handleHomeClick}
          onLogout={handleLogout}
          showDashboards={showDashboards}
          isComercialActive={isComercialActive}
          isConfiguracoesActive={isConfiguracoesActive}
          isReunioesActive={isReunioesActive}
          isLeadsActive={isLeadsActive}
          isReuniaoRealizadaActive={isReuniaoRealizadaActive}
          isVendasActive={isVendasActive}
        />
        {showComercialSecondary && (
          <SecondaryPanel
            currentPath={p}
            onNavigate={handleNavigate}
            showClosers={showClosers}
            panelMode={panelMode}
            onSetMode={setPanelMode}
            hovered={sidebarHovered}
          />
        )}
        {showConfiguracoesSecondary && (
          <ConfiguracoesPanel
            currentPath={p}
            onNavigate={handleNavigate}
            canAdminister={canAdminister}
            isAdmin={isAdmin}
            panelMode={panelMode}
            onSetMode={setPanelMode}
            hovered={sidebarHovered}
          />
        )}
      </div>

      {/* Mobile */}
      <MobileNav
        currentPath={p}
        onNavigate={handleNavigate}
        showDashboards={showDashboards}
        showClosers={showClosers}
        onLogout={handleLogout}
      />
    </TooltipProvider>
  );
}
