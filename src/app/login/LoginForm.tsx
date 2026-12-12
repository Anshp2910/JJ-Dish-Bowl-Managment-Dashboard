// ===========================
// Login Form - Client Component using Custom Auth
// ===========================

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, AlertCircle, Mail, Lock, Shield, Zap, Users } from 'lucide-react';

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Email address is required');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    if (!password) {
      setError('Password is required');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Invalid email or password. Please try again.');
        setLoading(false);
        return;
      }

      router.push(redirect);
      router.refresh();
    } catch {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        {/* Brand panel - Desktop only */}
        <aside className="auth-brand" aria-hidden="true">
          <div className="auth-brand-content">
            <div className="auth-brand-mark">
              <span className="brand-monogram">JJ</span>
            </div>
            <h2 className="auth-brand-title">
              Jay Jalaram
              <span>Rentals</span>
            </h2>
            <p className="auth-brand-tagline">
              Professional dish &amp; bowl rental management for weddings, feasts and celebrations.
            </p>

            <ul className="auth-features" role="list">
              <li className="auth-feature">
                <div className="auth-feature-icon" aria-hidden="true">
                  <Shield size={20} />
                </div>
                <div className="auth-feature-text">
                  <strong>Real-Time Stock</strong>
                  <span>Live dish &amp; bowl availability across every set</span>
                </div>
              </li>
              <li className="auth-feature">
                <div className="auth-feature-icon" aria-hidden="true">
                  <Zap size={20} />
                </div>
                <div className="auth-feature-text">
                  <strong>Automated Billing</strong>
                  <span>Order-to-return workflow with damage &amp; loss recovery</span>
                </div>
              </li>
              <li className="auth-feature">
                <div className="auth-feature-icon" aria-hidden="true">
                  <Users size={20} />
                </div>
                <div className="auth-feature-text">
                  <strong>Customer Insights</strong>
                  <span>History, dues &amp; top-rented sets at a glance</span>
                </div>
              </li>
            </ul>

            <div className="auth-brand-foot">
              <span>Ahmedabad</span>
              <span className="auth-brand-divider" aria-hidden="true">·</span>
              <span>Since 1998</span>
            </div>
          </div>
        </aside>

        {/* Sign-in panel */}
        <section className="auth-panel" aria-labelledby="signin-heading">
          <div className="auth-logo" aria-hidden="true">
            <span className="brand-monogram">JJ</span>
          </div>
          <h1 id="signin-heading" className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">
            Sign in to manage your rental inventory, orders and settlements.
          </p>

          {error && (
            <div className="auth-error" role="alert">
              <div className="error-icon" aria-hidden="true">
                <AlertCircle size={16} />
              </div>
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="email" className="form-label">Email address</label>
              <div className="input-wrapper">
                <div className="input-icon" aria-hidden="true">
                  <Mail size={18} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className={`form-input ${error ? 'error' : ''}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@yourbusiness.in"
                  aria-invalid={error ? 'true' : 'false'}
                  aria-describedby={error ? 'email-error' : undefined}
                  disabled={loading}
                />
              </div>
              {error && (
                <p id="email-error" className="form-error" role="alert">{error}</p>
              )}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="password" className="form-label">Password</label>
                <a href="/forgot-password" className="forgot-password-link">
                  Forgot password?
                </a>
              </div>
              <div className="input-wrapper password-wrapper">
                <div className="input-icon" aria-hidden="true">
                  <Lock size={18} />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${error ? 'error' : ''}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={error ? 'true' : 'false'}
                  aria-describedby={error ? 'password-error' : 'password-hint'}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
              <p id="password-hint" className="form-hint">Must be at least 8 characters</p>
              {error && (
                <p id="password-error" className="form-error" role="alert">{error}</p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="btn-spinner" size={16} aria-hidden="true" />
                  <span>Signing in…</span>
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <p className="auth-hint">
            Don't have an account? <a href="/signup">Create one</a>
          </p>

          <footer className="auth-footer">
            <p>
              <a href="/legal/privacy">Privacy Policy</a>
              <span className="footer-divider" aria-hidden="true">·</span>
              <a href="/legal/terms">Terms of Service</a>
            </p>
            <p className="auth-version">Jay Jalaram Rentals v1.0</p>
          </footer>
        </section>
      </div>
    </div>
  );
}