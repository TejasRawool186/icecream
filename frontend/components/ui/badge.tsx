import * as React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "error" | "info";
}

const variantStyles: Record<string, string> = {
  default: "bg-ice text-arctic border-border-ice",
  success: "bg-mint/15 text-green-800 border-mint/30",
  warning: "bg-orange/15 text-orange-900 border-orange/30",
  error:   "bg-berry/15 text-berry border-berry/30",
  info:    "bg-purple/15 text-purple border-purple/30",
};

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-pill text-xs font-body font-medium border",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
