import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number; // 0–100
}

export function Progress({ value, className, ...props }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "w-full h-2 bg-ice rounded-pill overflow-hidden",
        className
      )}
      {...props}
    >
      <div
        className="h-full bg-sky rounded-pill transition-all duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
