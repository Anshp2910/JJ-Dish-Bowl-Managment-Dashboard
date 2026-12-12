"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const DEMO_EMAIL = "admin@jayjalaram.example.in";
const DEMO_PASSWORD = "admin123";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      document.cookie = "auth_token=demo-token; path=/; max-age=604800; SameSite=Lax";
      document.cookie = `user_email=${encodeURIComponent(email)}; path=/; max-age=604800; SameSite=Lax`;
      router.push("/");
      router.refresh();
      return;
    }

    setError("That email and password combination does not match. Use the demo access details below.");
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        {/* Brand panel — jaali lattice watermark, no interactive role */}
        <aside className="auth-brand jaali jaali-light" aria-hidden="true">
          <div className="auth-brand-mark">JJ</div>
          <p className="auth-brand-title">
            Jay Jalaram
            <span>Rentals</span>
          </p>
          <p className="auth-brand-copy">
            Dish and bowl rental management for weddings, feasts and celebrations — from the first
            booking to the last returned piece.
          </p>
          <ul className="auth-brand-points">
            <li>Live stock, orders and returns in one place</li>
            <li>Damage and loss recovery calculated for you</li>
            <li>Daily revenue and top-rented items at a glance</li>
          </ul>
          <div className="auth-brand-foot">Ahmedabad · Since 1998</div>
        </aside>

        {/* Sign-in panel */}
        <section className="auth-panel" aria-labelledby="signin-heading">
          <div className="auth-logo" aria-hidden="true">JJ</div>
          <h1 id="signin-heading" className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">
            Sign in to manage inventory, rentals and settlements.
          </p>

          {error && (
            <div className="auth-error" role="alert">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email" className="form-label">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@jayjalaram.example.in"
                aria-invalid={error ? true : undefined}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                aria-invalid={error ? true : undefined}
              />
            </div>

            <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="auth-demo">
            <div className="auth-demo-head">
              <span className="auth-demo-title">Demo access</span>
              <button
                type="button"
                className="auth-demo-fill"
                onClick={() => {
                  setEmail(DEMO_EMAIL);
                  setPassword(DEMO_PASSWORD);
                  setError("");
                }}
              >
                Fill credentials
              </button>
            </div>
            <dl className="auth-demo-list">
              <div>
                <dt>Email</dt>
                <dd>{DEMO_EMAIL}</dd>
              </div>
              <div>
                <dt>Password</dt>
                <dd>{DEMO_PASSWORD}</dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </div>
  );
}
