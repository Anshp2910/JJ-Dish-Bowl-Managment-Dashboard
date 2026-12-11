"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ToastProvider } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
});

interface ShellProps {
  children: React.ReactNode;
}

export function Shell({ children }: ShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const pathname = usePathname();

  // Auth screens are full-bleed. Rendering the app chrome there would expose
  // protected navigation to signed-out visitors and prefetch protected routes.
  if (pathname?.startsWith("/auth")) {
    return (
      <QueryClientProvider client={queryClient}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    );
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <Sidebar
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            mobileOpen={mobileSidebarOpen}
            setMobileOpen={setMobileSidebarOpen}
          />
          {mobileSidebarOpen && (
            <div
              className="fixed inset-0 z-overlay bg-ink/30 backdrop-blur-[2px] md:hidden"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
          )}
          {/* The sidebar is fixed, so the content column has to reserve the
              sidebar width from the md breakpoint (below it the sidebar is an
              off-canvas drawer). */}
          <div
            className={cn(
              "flex min-w-0 flex-1 flex-col transition-[padding] duration-300 ease-out",
              collapsed
                ? "md:pl-[var(--layout-sidebar-collapsed)]"
                : "md:pl-[var(--layout-sidebar-width)]",
            )}
          >
            <Topbar onMenuClick={() => setMobileSidebarOpen(true)} />
            <main
              id="main-content"
              className="flex-1 overflow-y-auto bg-canvas"
              tabIndex={-1}
            >
              <div className="content-max-width px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
                {children}
              </div>
            </main>
          </div>
        </ToastProvider>
      </QueryClientProvider>
    </div>
  );
}
