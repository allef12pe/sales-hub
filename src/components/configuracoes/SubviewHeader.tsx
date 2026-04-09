import { ArrowLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface SubviewHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  onBack?: () => void;
  actions?: React.ReactNode;
  children?: React.ReactNode; // second row (tabs, filters, etc.)
  className?: string;
}

export default function SubviewHeader({ breadcrumbs, onBack, actions, children, className }: SubviewHeaderProps) {
  return (
    <div className={cn("sticky top-0 z-10 bg-background border-b border-border pb-3 space-y-3 -mx-4 -mt-4 px-4 pt-4 md:-mx-6 md:-mt-6 md:px-6 md:pt-6", className)}>
      <div className="flex items-center gap-2">
        {onBack && (
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}
        <nav className="flex items-center gap-1 text-sm flex-1 min-w-0">
          {breadcrumbs.map((bc, i) => (
            <span key={i} className="flex items-center gap-1 min-w-0">
              {i > 0 && <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />}
              {bc.onClick ? (
                <button onClick={bc.onClick} className="text-muted-foreground hover:text-foreground transition-colors truncate">
                  {bc.label}
                </button>
              ) : (
                <span className={cn("truncate", i === breadcrumbs.length - 1 ? "font-semibold text-foreground" : "text-muted-foreground")}>
                  {bc.label}
                </span>
              )}
            </span>
          ))}
        </nav>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
