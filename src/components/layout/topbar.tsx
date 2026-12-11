"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, Menu, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCurrentUser } from "@/actions/user";
import { cn } from "@/lib/utils";

interface TopbarProps {
  onMenuClick: () => void;
}

export function Topbar({ onMenuClick }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [dateLabel, setDateLabel] = useState("");
  const [userName, setUserName] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setDateLabel(
      new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((res) => {
      if (!cancelled && res.ok && res.user) {
        setUserName(res.user.name || res.user.email || "Admin");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleNewOrder = () => {
    if (pathname === "/orders") {
      document.getElementById("create-drawer-trigger")?.click();
    } else {
      router.push("/orders");
    }
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = search.trim();
    router.push(q ? `/orders?q=${encodeURIComponent(q)}` : "/orders");
  };

  const initials = userName
    ? userName
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "JJ";

  return (
    <header className="sticky top-0 z-sticky flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-gold/25 md:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden shrink-0 items-center gap-2 rounded-md border border-border bg-subtle/60 px-3 py-1.5 lg:flex">
          <Calendar className="h-3.5 w-3.5 text-caption" aria-hidden="true" />
          <span className="whitespace-nowrap text-[13px] font-medium tabular-nums text-body">
            {dateLabel || "—"}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
        <form
          onSubmit={handleSearch}
          role="search"
          className="relative hidden w-full max-w-xs shrink xl:block"
        >
          <label htmlFor="topbar-search" className="sr-only">
            Search rental orders
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-caption"
            aria-hidden="true"
          />
          <Input
            id="topbar-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search orders or customers…"
            className="h-9 bg-subtle/50 pl-9 text-[13px]"
          />
        </form>

        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-brand-hover ring-1 ring-brand/15"
            aria-hidden="true"
          >
            {initials}
          </div>
          <span className="hidden max-w-[140px] truncate text-[13px] font-semibold text-ink lg:block">
            {userName || "Admin"}
          </span>
        </div>

        <Button
          onClick={handleNewOrder}
          size="sm"
          className={cn("shrink-0", "sm:h-10 sm:px-4 sm:text-sm")}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">New Order</span>
          <span className="sr-only sm:hidden">New Rental Order</span>
        </Button>
      </div>
    </header>
  );
}
