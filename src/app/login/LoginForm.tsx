// ===========================
// Login Form — Client Component
// ===========================

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string>('');

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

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
      // In production, this would call your auth API
      // const res = await fetch('/api/auth/signin', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ email, password }),
      // });
      
      // Simulated auth for demo - replace with real API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // For demo purposes only - remove in production
      if (email === 'admin@jayjalaram.example.in' && password === 'admin123') {
        document.cookie = "auth_token=demo-token; path=/; max-age=604800; SameSite=Lax; Secure";
        document.cookie = `user_email=${encodeURIComponent(email)}; path=/; max-age=604800; SameSite=Lax; Secure`;
        setSuccess('Sign in successful! Redirecting...');
        setTimeout(() => {
          router.push(redirect);
          router.refresh();
        }, 800);
      } else {
        setError('Invalid email or password. Please try again.');
        setLoading(false);
      }
    } catch {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        {/* Brand panel */}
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

          {success && (
            <div className="auth-success" role="status">
              <svg className="success-icon" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="auth-error" role="alert">
              <svg className="error-icon" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
                className={`form-input ${error && !loading ? 'error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@yourbusiness.in"
                aria-invalid={error ? 'true' : 'false'}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label htmlFor="password" className="form-label">Password</label>
                <a href="/forgot-password" className="forgot-password-link" style={{ fontSize: '0.8125rem' }}>
                  Forgot password?
                </a>
              </div>
              <div className="password-input-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${error && !loading ? 'error' : ''}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={error ? 'true' : 'false'}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M2 2l20 20" />
                    </svg>
                  ) : (
                    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              <p className="form-hint">Must be at least 8 characters</p>
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <svg className="animate-spin" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                    <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="1" strokeLinecap="round" />
                  </svg>
                  <span>Signing in…</span>
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <div className="auth-demo">
            <p className="auth-demo-title">Demo access</p>
            <p className="auth-demo-note">
              Use the credentials below to explore the dashboard:
            </p>
            <dl className="auth-demo-list">
              <div>
                <dt>Email</dt>
                <dd><code>admin@jayjalaram.example.in</code></dd>
              </div>
              <div>
                <dt>Password</dt>
                <dd><code>admin123</code></dd>
              </div>
            </dl>
            <p className="auth-demo-warning">
              <strong>Note:</strong> Demo credentials are for evaluation only. 
              Production deployments should use proper authentication.
            </p>
          </div>

          <footer className="auth-footer">
            <p>
              <a href="/legal/privacy">Privacy Policy</a> · 
              <a href="/legal/terms">Terms of Service</a>
            </p>
            <p className="auth-version">Jay Jalaram Rentals v1.0</p>
          </footer>
        </section>
      </div>
    </div>
  );
}