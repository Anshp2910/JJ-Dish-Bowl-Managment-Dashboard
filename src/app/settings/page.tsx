"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Building,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  Shield,
  User,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { signOut } from "@/actions/auth";
import { getCurrentUser, updateProfile } from "@/actions/user";

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "organization", label: "Organization", icon: Building },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const { toast } = useToast();
  const router = useRouter();

  const handleSignOut = async () => {
    const res = await signOut();
    if (res.ok) {
      toast({ title: "Signed out", type: "success" });
      router.push("/auth/signin");
      router.refresh();
    } else {
      toast({
        title: "Sign out failed",
        description: res.error,
        type: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage your personal account, organization plan, and security preferences."
      />

      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-60 lg:shrink-0">
          <nav
            aria-label="Settings sections"
            className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-surface p-1.5 shadow-card lg:flex-col"
          >
            {TABS.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-gold/25",
                    active
                      ? "bg-brand-soft text-brand"
                      : "text-body hover:bg-subtle hover:text-ink",
                  )}
                >
                  <tab.icon
                    aria-hidden="true"
                    className={cn(
                      "h-[18px] w-[18px]",
                      active ? "text-brand" : "text-muted",
                    )}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          {activeTab === "profile" && <ProfileCard />}

          {activeTab === "organization" && (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-lg tracking-tight">
                  Organization
                </CardTitle>
                <CardDescription>
                  Manage your organization details and billing.
                </CardDescription>
                <Badge variant="neutral" className="shrink-0">
                  Placeholder
                </Badge>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                  <div className="flex items-start gap-3 p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
                      <Shield className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                        Plan
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink">
                          Starter Plan
                        </p>
                        <Badge variant="success">Active</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-subtle text-body">
                      <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                        Billing email
                      </p>
                      <p className="mt-1 truncate text-sm text-ink">
                        billing@example.com
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-subtle text-body">
                      <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                        Billing phone
                      </p>
                      <p className="mt-1 text-sm tabular-nums text-ink">
                        +91 98765 43210
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-ink">Plan upgrade</p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      Unlock multi-branch reporting and priority support.
                    </p>
                  </div>
                  <Button variant="outline" className="shrink-0">
                    Upgrade to Professional
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "notifications" && (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-lg tracking-tight">
                  Notifications
                </CardTitle>
                <CardDescription>
                  Choose which reminders reach your inbox.
                </CardDescription>
                <Badge variant="neutral" className="shrink-0">
                  Placeholder
                </Badge>
              </CardHeader>
              <CardContent className="space-y-1">
                <SwitchRow
                  id="notifications-rental-reminders"
                  icon={Bell}
                  title="Rental reminders"
                  description="Get notified when rentals are due for return."
                  defaultChecked
                />
                <SwitchRow
                  id="notifications-email"
                  icon={Mail}
                  title="Email notifications"
                  description="Receive order updates and balance summaries by email."
                  defaultChecked
                />
              </CardContent>
            </Card>
          )}

          {activeTab === "security" && (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-lg tracking-tight">
                  Security
                </CardTitle>
                <CardDescription>
                  Manage your account security settings.
                </CardDescription>
                <Badge variant="neutral" className="shrink-0">
                  Placeholder
                </Badge>
              </CardHeader>
              <CardContent className="space-y-1">
                <SecurityRow
                  icon={KeyRound}
                  title="Password"
                  description="Managed by your administrator. Contact support to reset."
                  action={
                    <Button variant="outline" size="sm" disabled>
                      Change password
                    </Button>
                  }
                />
                <SecurityRow
                  icon={Shield}
                  title="Two-factor authentication"
                  description="Not available on this plan."
                  action={
                    <Button variant="outline" size="sm" disabled>
                      Enable 2FA
                    </Button>
                  }
                />
                <SecurityRow
                  icon={LogOut}
                  tone="danger"
                  title="Sign out"
                  description="End this session and return to the sign-in screen."
                  action={
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleSignOut}
                    >
                      Sign out
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function SwitchRow({
  id,
  icon: Icon,
  title,
  description,
  defaultChecked = false,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  defaultChecked?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-4 last:border-b-0">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-subtle text-body">
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <label
            htmlFor={id}
            className="cursor-pointer text-sm font-semibold text-ink"
          >
            {title}
          </label>
          <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
            {description}
          </p>
        </div>
      </div>
      <label className="relative inline-flex shrink-0 cursor-pointer items-center">
        <input
          id={id}
          type="checkbox"
          defaultChecked={defaultChecked}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="h-6 w-11 rounded-full bg-subtle-strong transition-colors duration-200 peer-checked:bg-brand peer-focus-visible:ring-[3px] peer-focus-visible:ring-gold/25 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-surface shadow-card transition-transform duration-200 peer-checked:translate-x-5"
        />
      </label>
    </div>
  );
}

function SecurityRow({
  icon: Icon,
  title,
  description,
  action,
  tone = "default",
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action: ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
            tone === "danger"
              ? "bg-danger-soft text-danger"
              : "bg-subtle text-body",
          )}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p
            className={cn(
              "text-sm font-semibold",
              tone === "danger" ? "text-danger-text" : "text-ink",
            )}
          >
            {title}
          </p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
            {description}
          </p>
        </div>
      </div>
      <div className="shrink-0 sm:pl-4">{action}</div>
    </div>
  );
}

function ProfileCard() {
  const [form, setForm] = useState({
    name: "",
    email: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfile({ name: form.name, email: form.email });
    setSaving(false);
    if (res.ok) {
      toast({ title: "Profile saved", type: "success" });
    } else {
      toast({
        title: "Save failed",
        description: res.error,
        type: "destructive",
      });
    }
  }

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((res) => {
      if (cancelled) return;
      if (res.ok && res.user) {
        setForm({ name: res.user.name, email: res.user.email ?? "" });
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-lg tracking-tight">
          Profile
        </CardTitle>
        <CardDescription>
          Manage your personal account information.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-5" aria-busy="true">
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>
            <Skeleton className="h-10 w-32" />
            <span className="sr-only">Loading profile</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-full-name">Full name</Label>
                <Input
                  id="settings-full-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  autoComplete="name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settings-email">Email</Label>
                <Input
                  id="settings-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  autoComplete="email"
                />
              </div>
            </div>
            <div className="border-t border-border pt-5">
              <Button type="submit" disabled={saving || loading}>
                {saving ? "Saving…" : "Save profile"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
