import * as React from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface PermissionButtonProps extends ButtonProps {
  allowed: boolean;
  /** If true and not allowed, don't render at all (for view permissions) */
  hidden?: boolean;
  tooltipMessage?: string;
}

export const PermissionButton = React.forwardRef<HTMLButtonElement, PermissionButtonProps>(
  ({ allowed, hidden = false, tooltipMessage = "Você não tem permissão para esta ação", children, disabled, ...props }, ref) => {
    if (!allowed && hidden) return null;

    if (!allowed) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="inline-flex">
                <Button ref={ref} {...props} disabled className="pointer-events-none opacity-50">
                  {children}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">{tooltipMessage}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    return (
      <Button ref={ref} disabled={disabled} {...props}>
        {children}
      </Button>
    );
  }
);
PermissionButton.displayName = "PermissionButton";
