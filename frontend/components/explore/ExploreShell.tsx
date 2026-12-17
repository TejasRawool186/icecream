"use client";

import { ReactNode } from "react";

interface ExploreShellProps {
  title: string;
  description: string;
  note?: string;
  loading?: boolean;
  children: ReactNode;
}

export function ExploreShell({
  title,
  description,
  note,
  loading,
  children,
}: ExploreShellProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-heading font-bold text-3xl text-text-primary">{title}</h1>
        <p className="text-text-secondary mt-1">{description}</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-lg bg-ice/40 animate-pulse" aria-hidden="true" />
          ))}
        </div>
      ) : (
        children
      )}

      {note && !loading && (
        <p className="text-xs text-text-muted border-t border-border-ice pt-4">
          <span aria-hidden="true">ℹ</span> {note}
        </p>
      )}
    </div>
  );
}
