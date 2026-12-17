import * as React from "react";
import { cn } from "@/lib/utils";

interface IcePillButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: "sm" | "md" | "lg";
}

const sizeStyles: Record<string, string> = {
  sm: "px-4 py-1.5 text-sm",
  md: "px-6 py-2.5 text-base",
  lg: "px-8 py-3.5 text-lg",
};

export function IcePillButton({
  children,
  className,
  size = "md",
  ...props
}: IcePillButtonProps) {
  return (
    <button
      className={cn("btn-ice-pill", sizeStyles[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}
