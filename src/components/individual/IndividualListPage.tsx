import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface Person {
  id: string;
  name: string;
  role: string;
  roleLevel: "elite" | "senior" | "team" | "pleno" | "junior";
  avatarUrl?: string;
}

interface IndividualListPageProps {
  title: string;
  accentColor: string;
  people: Person[];
  basePath?: string;
  loading?: boolean;
}

const roleLevelColors: Record<Person["roleLevel"], string> = {
  elite: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  senior: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  team: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  pleno: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  junior: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30",
};

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const IndividualListPage = ({ title, accentColor, people, basePath, loading }: IndividualListPageProps) => {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const filtered = people.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        <div className={cn("h-1 w-16 rounded-full mt-2", accentColor)} />
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 bg-card border-border"
        />
      </div>

      <div className="space-y-2">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 rounded-lg bg-card border border-border">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          ))
        ) : (
          <>
            {filtered.map((person) => (
              <div
                key={person.id}
                onClick={() => basePath && navigate(`${basePath}/${person.id}`)}
                className="flex items-center gap-4 p-4 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors cursor-pointer"
              >
                <Avatar className="h-10 w-10">
                  {person.avatarUrl && (
                    <AvatarImage src={person.avatarUrl} alt={person.name} />
                  )}
                  <AvatarFallback className="bg-muted text-muted-foreground text-sm font-medium">
                    {getInitials(person.name)}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {person.name}
                  </p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "mt-1 text-[10px] font-semibold uppercase tracking-wider",
                      roleLevelColors[person.roleLevel]
                    )}
                  >
                    {person.role}
                  </Badge>
                </div>

                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </div>
            ))}

            {filtered.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhum colaborador encontrado.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default IndividualListPage;
