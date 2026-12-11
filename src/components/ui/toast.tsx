"use client";

import * as React from "react";
import { X, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastType = "default" | "destructive" | "success";

export interface Toast {
  id: string;
  title: string;
  description?: string;
  type?: ToastType;
  action?: React.ReactNode;
}

interface ToastContextType {
  toasts: Toast[];
  toast: (props: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextType | null>(null);

export function ToastProvider({
  children,
}: {
  children?: React.ReactNode;
}) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const toast = React.useCallback(
    (props: Omit<Toast, "id">) => {
      const id = Math.random().toString(36).slice(2, 9);
      setToasts((existing) => [...existing, { ...props, id }]);
      setTimeout(() => {
        setToasts((existing) => existing.filter((t) => t.id !== id));
      }, 6000);
    },
    [],
  );

  const dismiss = React.useCallback((id: string) => {
    setToasts((existing) => existing.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 top-4 z-toast flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:top-6"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((t) => (
          <Toast key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

type ToastProps = { toast: Toast; onDismiss: () => void };

const ICONS: Record<ToastType, React.ElementType> = {
  default: Info,
  destructive: AlertTriangle,
  success: CheckCircle2,
};

const TONES: Record<ToastType, { wrap: string; icon: string }> = {
  default: {
    wrap: "bg-surface border-border text-ink",
    icon: "text-brand",
  },
  success: {
    wrap: "bg-surface border-success-border text-ink",
    icon: "text-success",
  },
  destructive: {
    wrap: "bg-surface border-danger-border text-ink",
    icon: "text-danger",
  },
};

const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  ({ toast, onDismiss }, ref) => {
    const Icon = ICONS[toast.type ?? "default"];
    const tone = TONES[toast.type ?? "default"];
    return (
      <div
        ref={ref}
        role={toast.type === "destructive" ? "alert" : "status"}
        aria-live="polite"
        className={cn(
          "pointer-events-auto flex w-full max-w-sm flex-col gap-2 rounded-lg border p-4 shadow-raised",
          tone.wrap,
        )}
      >
        <div className="flex items-start gap-3">
          <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", tone.icon)} />
          <div className="min-w-0 flex-1">
            {toast.title && (
              <h3 className="text-sm font-semibold leading-snug">
                {toast.title}
              </h3>
            )}
            {toast.description && (
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-gold/25"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Dismiss</span>
          </button>
        </div>
        {toast.action && (
          <div className="flex items-center gap-2 pl-8">{toast.action}</div>
        )}
      </div>
    );
  },
);
Toast.displayName = "Toast";
