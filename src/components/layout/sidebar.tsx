"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Warehouse,
  Users,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/orders",
    label: "Rental Orders",
    icon: ClipboardList,
  },
  {
    href: "/inventory",
    label: "Inventory",
    icon: Warehouse,
  },
  {
    href: "/customers",
    label: "Customers",
    icon: Users,
  },
  {
    href: "/analytics",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
  },
] as const;

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen?: boolean;
  setMobileOpen?: (open: boolean) => void;
}

export function Sidebar({
  collapsed,
  setCollapsed,
  mobileOpen = false,
  setMobileOpen,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "jaali fixed inset-y-0 left-0 z-sticky flex flex-col border-r border-border bg-surface transition-[width,transform] duration-300 ease-out",
        // Below md the sidebar is an off-canvas drawer, from md up it is docked.
        "w-[var(--layout-sidebar-width)] md:translate-x-0",
        collapsed
          ? "md:w-[var(--layout-sidebar-collapsed)]"
          : "md:w-[var(--layout-sidebar-width)]",
        mobileOpen ? "translate-x-0 shadow-overlay" : "-translate-x-full",
      )}
    >
      <div
        className={cn(
          "flex h-16 shrink-0 items-center gap-2 border-b border-border",
          collapsed ? "md:justify-center md:px-2" : "justify-between px-4",
        )}
      >
        <Link
          href="/dashboard"
          className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/25"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-brand to-gold font-display text-sm font-semibold tracking-tight text-brand-foreground shadow-card">
            JJ
          </span>
          <span
            className={cn(
              "min-w-0 leading-tight",
              collapsed && "md:hidden",
            )}
          >
            <span className="block truncate font-display text-[17px] font-semibold tracking-tight text-ink">
              Jay Jalaram
            </span>
            <span className="block truncate text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
              Dish &amp; Bowl Rentals
            </span>
          </span>
        </Link>
        <div className={cn("flex items-center", collapsed && "md:hidden")}>
          <button
            type="button"
            onClick={() => setMobileOpen?.(false)}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/25 md:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden min-h-10 min-w-10 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/25 md:inline-flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-5 w-5" />
            ) : (
              <ChevronLeft className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      <nav
        aria-label="Primary"
        className={cn(
          "flex-1 overflow-y-auto py-4",
          collapsed ? "md:px-2" : "px-3",
        )}
      >
        <p
          className={cn(
            "mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-caption",
            collapsed && "md:hidden",
          )}
        >
          Operations
        </p>
        <ul className="space-y-1">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/25",
                    collapsed ? "md:justify-center md:px-2" : "px-3",
                    active
                      ? "bg-brand-soft text-brand-hover"
                      : "text-body hover:bg-subtle hover:text-ink",
                  )}
                  onClick={() => setMobileOpen?.(false)}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-y-2 left-0 w-[3px] rounded-full bg-brand transition-opacity",
                      active ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px] shrink-0 transition-colors",
                      active
                        ? "text-brand"
                        : "text-muted group-hover:text-body",
                    )}
                  />
                  <span className={cn(collapsed && "md:hidden")}>
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div
        className={cn(
          "shrink-0 border-t border-border p-3",
          collapsed && "md:px-2",
        )}
      >
        <p
          className={cn(
            "rounded-lg bg-subtle px-3 py-2.5 text-[11px] leading-relaxed text-muted",
            collapsed && "md:hidden",
          )}
        >
          Rentals, returns and balances in one ledger.
        </p>
        <p
          className={cn(
            "hidden text-center font-display text-xs font-semibold text-muted md:block",
            !collapsed && "md:hidden",
          )}
          aria-hidden={!collapsed}
        >
          JJ
        </p>
      </div>
    </aside>
  );
}
