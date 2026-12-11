"use client";

import { default as Dynamic } from 'next/dynamic';
import { Component, ReactNode } from 'react';

class ErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const App = Dynamic(() => import('../App'), { ssr: false });

export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <ErrorBoundary fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>
      <h2>Something went wrong</h2>
      <p>Please refresh the page or try again later.</p>
      <button onClick={() => window.location.reload()} style={{ marginTop: '1rem', padding: '0.5rem 1rem' }}>
        Reload Page
      </button>
    </div>}>
      <App />
    </ErrorBoundary>
  );
}