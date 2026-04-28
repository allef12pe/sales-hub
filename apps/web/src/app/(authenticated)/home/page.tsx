"use client";

import { CalendarDays, Users, DollarSign, BarChart3 } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/shared/ui/card";
import { useAuthStore } from "@/features/auth";

const QUICK_ACCESS = [
  {
    href: "/reunioes",
    icon: CalendarDays,
    label: "Reuniões",
    description: "Acompanhe reuniões agendadas e realizadas",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    href: "/leads",
    icon: Users,
    label: "Leads",
    description: "Gerencie e qualifique seus leads",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  {
    href: "/vendas",
    icon: DollarSign,
    label: "Vendas",
    description: "Acompanhe negócios fechados",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
  },
  {
    href: "/comercial",
    icon: BarChart3,
    label: "Comercial",
    description: "Dashboards e métricas do time",
    color: "text-purple-400",
    bg: "bg-purple-500/10",
  },
];

export default function HomePage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-8 max-w-4xl">

      {/* Saudação */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold">
          Olá, {user?.name?.split(" ")[0] ?? "bem-vindo"}! 👋
        </h1>
        <p className="text-muted-foreground">
          Visão geral da sua performance comercial
        </p>
      </div>

      {/* Acesso rápido */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
          Acesso rápido
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {QUICK_ACCESS.map(({ href, icon: Icon, label, description, color, bg }) => (
            <Link key={href} href={href}>
              <Card className="bg-card hover:bg-card/80 transition-colors cursor-pointer group">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className={`${bg} rounded-lg p-3 shrink-0`}>
                    <Icon className={`h-6 w-6 ${color}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold group-hover:text-primary transition-colors">
                      {label}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">
                      {description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
