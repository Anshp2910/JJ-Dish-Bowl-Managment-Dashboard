"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const HIGHLIGHTS = [
  "Live stock, out-on-rent, and return tracking",
  "Automatic advance and balance ledgers per order",
  "Every return, edit, and settlement on the record",
] as const;

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError(
          result.error === "CredentialsSignin"
            ? "Incorrect email or password."
            : result.error,
        );
        setIsLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("An unexpected error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel — jaali watermark, hidden below lg where the form gets the full screen */}
      <aside className="jaali jaali-light relative hidden flex-col justify-between overflow-hidden bg-ink px-10 py-10 lg:flex xl:px-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full opacity-20 blur-[120px]"
          style={{ backgroundColor: "var(--brand-primary)" }}
        />

        <div className="relative flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-linear-to-br from-brand to-gold font-display text-[15px] font-semibold tracking-tight text-brand-foreground shadow-card">
            JJ
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[18px] font-semibold tracking-tight text-canvas">
              Jay Jalaram
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-canvas/50">
              Dish &amp; Bowl Rentals
            </span>
          </span>
        </div>

        <div className="relative max-w-md">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            Rental ledger
          </p>
          <h1 className="font-display text-[38px] leading-[1.1] tracking-tight text-canvas xl:text-[44px]">
            Every dish out.
            <br />
            Every rupee accounted for.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-canvas/65">
            Run rentals, returns, deposits, and outstanding balances from one
            ledger built for the way the business actually works.
          </p>

          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[13px] leading-relaxed text-canvas/75"
              >
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-canvas/10 pt-5 text-[11px] text-canvas/40">
          <span>Jay Jalaram · Operations console</span>
          <span>Authorised access only</span>
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex flex-col items-center justify-center bg-canvas px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-linear-to-br from-brand to-gold font-display text-sm font-semibold tracking-tight text-brand-foreground shadow-card">
            JJ
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[17px] font-semibold tracking-tight text-ink">
              Jay Jalaram
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
              Dish &amp; Bowl Rentals
            </span>
          </span>
        </div>

        <div className="zari-top w-full max-w-md overflow-hidden rounded-lg border border-border bg-surface shadow-raised">
          <div className="px-6 pb-5 pt-7 sm:px-8">
            <h2 className="font-display text-[26px] leading-tight tracking-tight text-ink">
              Sign in
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Use the account your administrator issued you.
            </p>
          </div>

          <div className="px-6 pb-7 sm:px-8">
            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="mb-5 flex items-start gap-2.5 rounded-md border border-danger-border bg-danger-soft px-3.5 py-3"
              >
                <AlertTriangle
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                />
                <p className="text-[13px] leading-relaxed text-danger-text">
                  {error}
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signin-email">Email address</Label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-caption"
                  />
                  <Input
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="you@jayjalaram.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signin-password">Password</Label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-caption"
                  />
                  <Input
                    id="signin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-gold/25"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  "Signing in…"
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </form>

            <p className="mt-5 flex items-start gap-2 border-t border-border pt-5 text-xs leading-relaxed text-muted">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal"
              />
              Access is role-based. Need an account or a reset? Contact your
              administrator.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-caption">
          Jay Jalaram Dashboard · Authorised personnel only
        </p>
      </main>
    </div>
  );
}
