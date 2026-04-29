"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  BarChart3,
  CalendarDays,
  Users,
  FileText,
  DollarSign,
  Settings,
  User,
  LogOut,
  Menu,
  ChevronDown,
  Check,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { cn } from "@/shared/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { Separator } from "@/shared/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/shared/ui/sheet";

// ─── Types ────────────────────────────────────────────────────────────────────

type PanelMode = "expanded" | "collapsed" | "hover";

// ─── Leaf nav item (no children) ─────────────────────────────────────────────

function LeafItem({
  href,
  label,
  currentPath,
  onNavigate,
  className,
}: {
  href: string;
  label: string;
  currentPath: string;
  onNavigate?: (path: string) => void;
  className?: string;
}) {
  const isActive = currentPath === href || currentPath.startsWith(href + "/");

  if (onNavigate) {
    return (
      <button
        onClick={() => onNavigate(href)}
        className={cn(
          "w-full text-left text-sm py-2 px-3 transition-colors border-l-2",
          isActive
            ? "border-primary text-sidebar-foreground font-bold"
            : "border-muted-foreground/20 text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
          className,
        )}
      >
        {label}
      </button>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "block text-sm py-2 px-3 transition-colors border-l-2",
        isActive
          ? "border-primary text-sidebar-foreground font-bold"
          : "border-muted-foreground/20 text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
        className,
      )}
    >
      {label}
    </Link>
  );
}

// ─── Parent nav item (collapsible, has children) ──────────────────────────────

function ParentItem({
  label,
  isActive,
  href,
  children,
}: {
  label: string;
  isActive: boolean;
  href: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(isActive);

  // Quando rota ativa muda, garantir que o submenu correspondente abra
  useEffect(() => {
    if (isActive) setOpen(true);
  }, [isActive]);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div
        className={cn(
          "w-full flex items-center rounded-sm transition-colors",
          isActive
            ? "bg-primary/90 text-primary-foreground font-bold"
            : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
        )}
      >
        <Link
          href={href}
          className="flex-1 text-sm py-2 px-3 truncate"
        >
          {label}
        </Link>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            aria-label={open ? `Recolher ${label}` : `Expandir ${label}`}
            className="px-2 py-2 flex items-center justify-center"
          >
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
                open ? "rotate-180" : "rotate-0",
              )}
            />
          </button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="overflow-hidden data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up">
        <div className="ml-3 mt-0.5 space-y-0.5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

// ─── Comercial secondary panel ───────────────────────────────────────────────

function SecondaryPanel({
  currentPath,
  panelMode,
  onSetMode,
  hovered,
}: {
  currentPath: string;
  panelMode: PanelMode;
  onSetMode: (mode: PanelMode) => void;
  hovered: boolean;
}) {
  const isExpanded = panelMode === "expanded" || (panelMode === "hover" && hovered);
  const isPreVendasActive = currentPath.startsWith("/comercial/prevendas");
  const isPreVendasGerencialActive = currentPath.startsWith("/comercial/prevendas/gerencial");
  const isCloserActive = currentPath.startsWith("/comercial/closer");
  const isCloserGerencialActive = currentPath.startsWith("/comercial/closer/gerencial");

  const modeOptions: { value: PanelMode; label: string }[] = [
    { value: "expanded", label: "Expandido" },
    { value: "collapsed", label: "Colapsado" },
    { value: "hover", label: "Expandir ao passar o mouse" },
  ];

  return (
    <div
      className={cn(
        "bg-sidebar border-r border-sidebar-border flex flex-col h-full transition-all duration-200 overflow-hidden",
        isExpanded ? "w-56" : "w-10",
      )}
    >
      <div className={cn("p-4 pb-2 flex items-center", isExpanded ? "justify-between" : "justify-center")}>
        {isExpanded && (
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Comercial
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
            <LeafItem href="/comercial/funil" label="Funil" currentPath={currentPath} />
            <ParentItem
              label="Pré-Vendas"
              isActive={isPreVendasActive}
              href="/comercial/prevendas/gerencial"
            >
              <ParentItem
                label="Gerencial"
                isActive={isPreVendasGerencialActive}
                href="/comercial/prevendas/gerencial"
              >
                <LeafItem href="/comercial/prevendas/gerencial/leads" label="Métricas de Leads" currentPath={currentPath} />
                <LeafItem href="/comercial/prevendas/gerencial/atendimento" label="Métricas de Atendimento" currentPath={currentPath} />
                <LeafItem href="/comercial/prevendas/gerencial/custos" label="Custos" currentPath={currentPath} />
                <LeafItem href="/comercial/prevendas/gerencial/weekly" label="Weekly" currentPath={currentPath} />
              </ParentItem>
              <LeafItem href="/comercial/prevendas/individual" label="Individual" currentPath={currentPath} />
            </ParentItem>
            <ParentItem
              label="Closers"
              isActive={isCloserActive}
              href="/comercial/closer/gerencial"
            >
              <ParentItem
                label="Gerencial"
                isActive={isCloserGerencialActive}
                href="/comercial/closer/gerencial"
              >
                <LeafItem href="/comercial/closer/gerencial/oportunidades" label="Métricas de Oportunidades" currentPath={currentPath} />
                <LeafItem href="/comercial/closer/gerencial/follow" label="Métricas de Follow" currentPath={currentPath} />
                <LeafItem href="/comercial/closer/gerencial/custos" label="Custos" currentPath={currentPath} />
                <LeafItem href="/comercial/closer/gerencial/weekly" label="Weekly" currentPath={currentPath} />
              </ParentItem>
              <LeafItem href="/comercial/closer/individual" label="Individual" currentPath={currentPath} />
            </ParentItem>
          </nav>
        </>
      )}
    </div>
  );
}

// ─── Configurações secondary panel ───────────────────────────────────────────

function ConfiguracoesPanel({
  currentPath,
  panelMode,
  onSetMode,
  hovered,
}: {
  currentPath: string;
  panelMode: PanelMode;
  onSetMode: (mode: PanelMode) => void;
  hovered: boolean;
}) {
  const isExpanded = panelMode === "expanded" || (panelMode === "hover" && hovered);
  const isAdminActive = currentPath.startsWith("/configuracoes/admin");
  const isPermissoesActive = currentPath.startsWith("/configuracoes/permissoes");

  const modeOptions: { value: PanelMode; label: string }[] = [
    { value: "expanded", label: "Expandido" },
    { value: "collapsed", label: "Colapsado" },
    { value: "hover", label: "Expandir ao passar o mouse" },
  ];

  return (
    <div
      className={cn(
        "bg-sidebar border-r border-sidebar-border flex flex-col h-full transition-all duration-200 overflow-hidden",
        isExpanded ? "w-56" : "w-10",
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
            <LeafItem href="/configuracoes/perfil" label="Perfil" currentPath={currentPath} />
            <ParentItem
              label="Administração"
              isActive={isAdminActive || isPermissoesActive}
              href="/configuracoes/admin/funil"
            >
              <LeafItem href="/configuracoes/admin/funil" label="Funil" currentPath={currentPath} />
              <LeafItem href="/configuracoes/admin/segmentos" label="Segmentos" currentPath={currentPath} />
              <LeafItem href="/configuracoes/admin/usuarios" label="Usuários" currentPath={currentPath} />
              <LeafItem href="/configuracoes/admin/times" label="Times" currentPath={currentPath} />
              <LeafItem href="/configuracoes/admin/funcoes" label="Funções" currentPath={currentPath} />
              <ParentItem
                label="Permissões"
                isActive={isPermissoesActive}
                href="/configuracoes/permissoes"
              >
                <LeafItem href="/configuracoes/permissoes/leads" label="Leads" currentPath={currentPath} />
                <LeafItem href="/configuracoes/permissoes/reunioes" label="Reuniões" currentPath={currentPath} />
                <LeafItem href="/configuracoes/permissoes/vendas" label="Vendas" currentPath={currentPath} />
              </ParentItem>
            </ParentItem>
          </nav>
        </>
      )}
    </div>
  );
}

// ─── Icon Rail ────────────────────────────────────────────────────────────────

function IconRail({
  currentPath,
  onSectionClick,
  onLogout,
}: {
  currentPath: string;
  onSectionClick: (section: string) => void;
  onLogout: () => void;
}) {
  const isActive = (prefix: string) => currentPath.startsWith(prefix);
  const isHome = !["comercial", "reunioes", "leads", "reuniao-realizada", "vendas", "configuracoes"]
    .some((s) => currentPath.startsWith(`/${s}`));

  const navItems = [
    { section: "home", icon: Home, label: "Home", active: isHome },
    { section: "reunioes", icon: CalendarDays, label: "Reuniões", active: isActive("/reunioes") },
    { section: "leads", icon: Users, label: "Leads", active: isActive("/leads") },
    { section: "reuniao-realizada", icon: FileText, label: "Reunião Realizada", active: isActive("/reuniao-realizada") },
    { section: "vendas", icon: DollarSign, label: "Vendas", active: isActive("/vendas") },
    { section: "comercial", icon: BarChart3, label: "Comercial", active: isActive("/comercial") },
  ];

  return (
    <div className="w-14 bg-sidebar border-r border-sidebar-border flex flex-col items-center py-3 h-full shrink-0">
      {/* Logo */}
      <div className="mb-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-icon.png" alt="12P" className="h-7 w-7 object-contain" />
      </div>
      <Separator className="w-8 mb-3 bg-sidebar-border" />

      {/* Nav icons */}
      <div className="flex-1 flex flex-col items-center gap-1">
        {navItems.map(({ section, icon: Icon, label, active }) => (
          <Tooltip key={section}>
            <TooltipTrigger asChild>
              <button
                onClick={() => onSectionClick(section)}
                aria-label={label}
                className={cn(
                  "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-foreground"
                    : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
                )}
              >
                <Icon className="h-5 w-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">{label}</TooltipContent>
          </Tooltip>
        ))}
      </div>

      {/* Footer */}
      <Separator className="w-8 mb-2 bg-sidebar-border" />
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => onSectionClick("configuracoes")}
            aria-label="Configurações"
            className={cn(
              "h-10 w-10 flex items-center justify-center rounded-md transition-colors",
              isActive("/configuracoes")
                ? "bg-sidebar-accent text-sidebar-foreground"
                : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
            )}
          >
            <Settings className="h-5 w-5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">Configurações</TooltipContent>
      </Tooltip>

      <Popover>
        <PopoverTrigger asChild>
          <button
            aria-label="Conta"
            className="h-10 w-10 flex items-center justify-center rounded-md text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
          >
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

// ─── Mobile navigation ────────────────────────────────────────────────────────

function MobileNav({
  currentPath,
  onNavigate,
  onLogout,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const handleNav = (path: string) => { onNavigate(path); setOpen(false); };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          aria-label="Abrir menu"
          className="fixed top-3 left-3 z-50 md:hidden h-9 w-9 rounded-md bg-sidebar/80 backdrop-blur-sm border border-sidebar-border shadow-sm flex items-center justify-center text-sidebar-foreground"
        >
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 bg-sidebar p-0 border-sidebar-border">
        <div className="p-4 flex items-center gap-2 border-b border-sidebar-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-icon.png" alt="12P" className="h-7 w-7 object-contain" />
          <span className="font-semibold text-sidebar-foreground">12P</span>
        </div>
        <nav className="p-2 space-y-0.5 overflow-y-auto">
          <LeafItem href="/home" label="Home" currentPath={currentPath} onNavigate={handleNav} />
          <Separator className="my-2 bg-sidebar-border" />
          <LeafItem href="/reunioes" label="Reuniões" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/leads" label="Leads" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/reuniao-realizada" label="Reunião Realizada" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/vendas" label="Vendas" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/comercial/funil" label="Comercial — Funil" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/comercial/prevendas/gerencial/leads" label="Comercial — Leads" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/comercial/prevendas/gerencial/atendimento" label="Comercial — Atendimento" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/comercial/prevendas/individual" label="Comercial — SDR Individual" currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/comercial/closer/gerencial" label="Comercial — Closer Ger." currentPath={currentPath} onNavigate={handleNav} />
          <LeafItem href="/comercial/closer/individual" label="Comercial — Closer Ind." currentPath={currentPath} onNavigate={handleNav} />
          <Separator className="my-2 bg-sidebar-border" />
          <LeafItem href="/configuracoes/perfil" label="Configurações" currentPath={currentPath} onNavigate={handleNav} />
        </nav>
        <div className="absolute bottom-4 left-0 right-0 px-2">
          <Separator className="mb-2 bg-sidebar-border" />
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

// ─── Main export ──────────────────────────────────────────────────────────────

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useLogout();
  const [panelMode, setPanelMode] = useState<PanelMode>("hover");
  const [hovered, setHovered] = useState(false);

  const isConfiguracoesActive = pathname.startsWith("/configuracoes");
  const isComercialActive = pathname.startsWith("/comercial");

  const handleSectionClick = (section: string) => {
    const routes: Record<string, string> = {
      home: "/home",
      reunioes: "/reunioes",
      leads: "/leads",
      "reuniao-realizada": "/reuniao-realizada",
      vendas: "/vendas",
      comercial: "/comercial/funil",
      configuracoes: "/configuracoes/perfil",
    };
    const target = routes[section];
    if (target) router.push(target);
  };

  return (
    <TooltipProvider delayDuration={300}>
      {/* Desktop */}
      <div
        className="hidden md:flex h-screen sticky top-0 shrink-0"
        onMouseEnter={() => panelMode === "hover" && setHovered(true)}
        onMouseLeave={() => panelMode === "hover" && setHovered(false)}
      >
        <IconRail
          currentPath={pathname}
          onSectionClick={handleSectionClick}
          onLogout={logout}
        />
        {isComercialActive && (
          <SecondaryPanel
            currentPath={pathname}
            panelMode={panelMode}
            onSetMode={setPanelMode}
            hovered={hovered}
          />
        )}
        {isConfiguracoesActive && (
          <ConfiguracoesPanel
            currentPath={pathname}
            panelMode={panelMode}
            onSetMode={setPanelMode}
            hovered={hovered}
          />
        )}
      </div>

      {/* Mobile */}
      <MobileNav
        currentPath={pathname}
        onNavigate={(path) => router.push(path)}
        onLogout={logout}
      />
    </TooltipProvider>
  );
}
