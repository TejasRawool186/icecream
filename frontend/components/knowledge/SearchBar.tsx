"use client";

import { useState, useRef } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  onSearch: (query: string) => void;
  loading?: boolean;
  placeholder?: string;
}

export function SearchBar({
  onSearch,
  loading = false,
  placeholder = "Search knowledge base…",
}: SearchBarProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) onSearch(value.trim());
  };

  const handleClear = () => {
    setValue("");
    inputRef.current?.focus();
    onSearch("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="relative flex items-center"
    >
      <Search
        className="absolute left-4 w-5 h-5 text-text-muted pointer-events-none"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label="Search knowledge base"
        className={cn(
          "w-full pl-12 pr-24 py-3 rounded-xl border-2 border-border-arctic",
          "bg-surface-panel font-body text-base text-text-primary",
          "placeholder:text-text-muted",
          "focus:outline-none focus:border-sky focus:ring-2 focus:ring-sky/30",
          "transition-all duration-150"
        )}
      />
      <div className="absolute right-2 flex gap-1">
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 rounded-md text-text-muted hover:text-arctic hover:bg-ice/50 transition-colors"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="submit"
          disabled={!value.trim() || loading}
          className="btn-ice-pill text-sm px-4 py-1.5 disabled:opacity-50"
        >
          {loading ? "Searching…" : "Search"}
        </button>
      </div>
    </form>
  );
}
