"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_SECTIONS = [
  {
    label: "Conta",
    items: [{ href: "/configuracoes/perfil", label: "Meu Perfil" }],
  },
  {
    label: "Administração",
    items: [
      { href: "/configuracoes/admin/usuarios", label: "Usuários" },
      { href: "/configuracoes/admin/colaboradores", label: "Colaboradores" },
      { href: "/configuracoes/admin/times", label: "Times" },
      { href: "/configuracoes/admin/funcoes", label: "Funções" },
      { href: "/configuracoes/admin/funil", label: "Funil" },
      { href: "/configuracoes/admin/segmentos", label: "Segmentos" },
      { href: "/configuracoes/admin/metas", label: "Metas" },
      { href: "/configuracoes/admin/feriados", label: "Feriados" },
    ],
  },
  {
    label: "Permissões",
    items: [
      { href: "/configuracoes/permissoes/leads", label: "Leads" },
      { href: "/configuracoes/permissoes/reunioes", label: "Reuniões" },
      { href: "/configuracoes/permissoes/vendas", label: "Vendas" },
    ],
  },
];

export default function ConfiguracoesLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Gerencie usuários, times, funções e permissões
        </p>
      </div>

      <div className="flex gap-8">
        {/* Sidebar nav */}
        <nav className="w-48 shrink-0 space-y-6">
          {NAV_SECTIONS.map(({ label, items }) => (
            <div key={label}>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                {label}
              </p>
              <ul className="space-y-0.5">
                {items.map(({ href, label: itemLabel }) => {
                  const active = pathname === href || pathname.startsWith(href + "/");
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        className={`block px-3 py-1.5 rounded-md text-sm transition-colors ${
                          active
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                        }`}
                      >
                        {itemLabel}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
