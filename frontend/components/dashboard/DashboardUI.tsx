"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Snowflake, X } from "lucide-react";
import { FrostedGlass, Icicles, SnowGlobe, WinterDivider } from "snowpile/react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useWinterEffects } from "@/components/winter/WinterEffectsProvider";

/* ─── Page Container & Header ─────────────────────────────────────────────── */

export function PageContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("max-w-6xl mx-auto space-y-6", className)}>
      {children}
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: Array<{ label: string; href?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B] mb-2">
      {items.map((item, idx) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          {idx > 0 && <span aria-hidden="true">/</span>}
          <span className={idx === items.length - 1 ? "font-semibold text-[#102343]" : ""}>
            {item.label}
          </span>
        </span>
      ))}
    </nav>
  );
}

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  winterAccent?: boolean;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  winterAccent = false,
}: PageHeaderProps) {
  const { enabled, reducedMotion } = useWinterEffects();
  const showIcicles = winterAccent && enabled && !reducedMotion;

  const inner = (
    <div className="rounded-[6px] bg-[#071B49] text-white border border-[#123477] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-[0_4px_16px_rgba(7,27,73,0.1)]">
      <div>
        {eyebrow && (
          <span
            data-winter-catch
            className="inline-flex items-center gap-1.5 bg-[#FFB84D] text-[#071B49] text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 mb-2"
          >
            <Snowflake className="w-3 h-3" aria-hidden="true" />
            {eyebrow}
          </span>
        )}
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
          {title}
        </h1>
        {description && (
          <p className="text-[#B8EDFF] text-sm mt-1 max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
    </div>
  );

  return showIcicles ? (
    <Icicles length={24} spacing={34} growTime={0}>
      {inner}
    </Icicles>
  ) : (
    inner
  );
}

export function SectionHeading({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 mb-3">
      <h2 className="font-display font-bold text-lg text-[#102343]">{title}</h2>
      {action}
    </div>
  );
}

/* ─── Cards & Dividers ────────────────────────────────────────────────────── */

export function ContentCard({
  title,
  description,
  children,
  frosted = false,
  className,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  frosted?: boolean;
  className?: string;
}) {
  const { enabled, reducedMotion } = useWinterEffects();
  const useFrost = frosted && enabled && !reducedMotion;

  const content = (
    <div
      className={cn(
        "rounded-[6px] bg-white border border-[#DCE8F0] shadow-[0_2px_10px_rgba(7,27,73,0.05)] p-6",
        useFrost && "bg-white/92",
        className
      )}
    >
      {(title || description) && (
        <div className="mb-4">
          {title && (
            <h3 className="font-heading font-bold text-lg text-[#102343]">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-sm text-[#64748B] mt-0.5">{description}</p>
          )}
        </div>
      )}
      {children}
    </div>
  );

  return useFrost ? (
    <FrostedGlass variant="light" frostEdge={false} wipe={false}>
      {content}
    </FrostedGlass>
  ) : (
    content
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-[6px] bg-white border border-[#DCE8F0] border-t-4 border-t-[#FFB84D] p-5 shadow-[0_2px_8px_rgba(7,27,73,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#123477]">
            {label}
          </p>
          <p className="text-3xl font-display font-bold text-[#102343] mt-1.5 tabular-nums">
            {value}
          </p>
          {sub && <p className="text-xs font-medium text-[#64748B] mt-1">{sub}</p>}
        </div>
        <div className="p-2.5 bg-[#071B49] text-[#FFB84D]">
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function DashboardDivider() {
  const { enabled } = useWinterEffects();
  if (!enabled) {
    return <hr className="border-t border-[#DCE8F0] my-2" />;
  }
  return <WinterDivider variant="icicle" className="my-2 opacity-60" />;
}

/* ─── Buttons & Inputs ────────────────────────────────────────────────────── */

export function PrimaryButton(props: ButtonProps) {
  return <Button variant="primary" {...props} />;
}

export function SecondaryButton(props: ButtonProps) {
  return <Button variant="secondary" {...props} />;
}

export function IconButton({
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-none border border-[#DCE8F0] bg-white text-[#102343] hover:border-[#071B49] hover:bg-[#EAF7FC] transition-colors cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function FormField({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-[#102343] mb-1.5"
      >
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-[#64748B] mt-1">{hint}</p>}
    </div>
  );
}

/* ─── States: Empty, Loading, Error ───────────────────────────────────────── */

export function EmptyState({
  title,
  message,
  action,
  snowGlobe = false,
}: {
  title: string;
  message: string;
  action?: ReactNode;
  snowGlobe?: boolean;
}) {
  const { enabled, reducedMotion } = useWinterEffects();
  return (
    <div className="text-center py-8 px-4 flex flex-col items-center gap-3">
      {snowGlobe && enabled && !reducedMotion && (
        <SnowGlobe size={96} flakes={90} motion={false} className="mb-1">
          <div className="flex h-full w-full items-center justify-center text-[#55C7E8]">
            <Snowflake className="w-7 h-7" aria-hidden="true" />
          </div>
        </SnowGlobe>
      )}
      <p className="font-display font-semibold text-[#102343]">{title}</p>
      <p className="text-sm text-[#64748B] max-w-md">{message}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-24 rounded-[6px] bg-white border border-[#DCE8F0] animate-pulse"
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-[6px] border border-berry/40 bg-berry/10 px-4 py-3 text-sm font-medium text-berry"
    >
      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

/* ─── Modal & Toast ───────────────────────────────────────────────────────── */

export function ModalDialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B49]/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-[6px] bg-white border border-[#DCE8F0] shadow-modal p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="font-heading font-bold text-lg text-[#102343]">{title}</h3>
          <IconButton onClick={onClose} aria-label="Close dialog">
            <X className="w-4 h-4" />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error";
}

const ToastContext = createContext<{
  pushToast: (message: string, tone?: "success" | "error") => void;
}>({ pushToast: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((message: string, tone: "success" | "error" = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-center gap-2 rounded-[4px] border px-4 py-2.5 text-sm font-medium shadow-card bg-white",
              t.tone === "error"
                ? "border-berry/40 text-berry"
                : "border-[#DCE8F0] text-[#102343]"
            )}
          >
            {t.tone === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#36D8C4] shrink-0" aria-hidden="true" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
