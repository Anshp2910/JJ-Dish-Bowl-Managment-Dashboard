// ===========================
// Forgot Password Form — Client Component
// ===========================

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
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

    setLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'An error occurred. Please try again.');
        return;
      }

      setSuccess('If an account exists for this email, you will receive password reset instructions shortly.');
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-brand jaali jaali-light" aria-hidden="true">
          <div className="auth-brand-mark">JJ</div>
          <p className="auth-brand-title">
            Jay Jalaram
            <span>Rentals</span>
          </p>
          <p className="auth-brand-copy">
            Dish and bowl rental management for weddings, feasts and celebrations.
          </p>
        </aside>

        <section className="auth-panel" aria-labelledby="reset-heading">
          <div className="auth-logo" aria-hidden="true">JJ</div>
          
          <button
            type="button"
            className="back-link"
            onClick={() => router.push('/login')}
            aria-label="Back to sign in"
          >
            <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span>Back to sign in</span>
          </button>

          <h1 id="reset-heading" className="auth-title">Reset password</h1>
          <p className="auth-subtitle">
            Enter your email address and we'll send you a link to reset your password.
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
                  <span>Sending link…</span>
                </>
              ) : (
                'Send reset link'
              )}
            </button>
          </form>

          <p className="auth-hint">
            Didn't receive the email? <a href="/forgot-password">Try again</a> or 
            <a href="/login">return to sign in</a>.
          </p>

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