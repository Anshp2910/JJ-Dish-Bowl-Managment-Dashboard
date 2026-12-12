// ===========================
// Page Loader — skeleton screens for lazy-loaded pages
// ===========================

"use client";

import { Package, Users, ShoppingBag, LayoutDashboard } from 'lucide-react';

interface PageLoaderProps {
  variant?: 'dashboard' | 'orders' | 'customers' | 'inventory' | 'default';
}

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

function Skeleton({ className = '', style, ...rest }: SkeletonProps) {
  return (
    <div className={`skeleton ${className}`} style={style} {...rest} />
  );
}

function SkeletonText({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <Skeleton className={className} style={{ height: '1rem', borderRadius: 'var(--radius-sm)', ...style }} />;
}

function SkeletonCard({ children, className = '', style }: { children?: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`skeleton-card ${className}`} style={style}>
      {children}
    </div>
  );
}

export function PageLoader({ variant = 'default' }: PageLoaderProps) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      {variant === 'dashboard' && (
        <div className="workspace-content" aria-busy="true" aria-label="Loading dashboard">
          <div className="page-header skeleton">
            <SkeletonText style={{ width: '40%', height: '1.5rem' }} />
            <SkeletonText style={{ width: '60%', height: '1rem' }} />
          </div>
          <div className="kpi-grid skeleton-grid">
            {[1, 2, 3, 4].map(i => (
              <SkeletonCard key={i}>
                <SkeletonText style={{ width: '60%', height: '0.875rem' }} />
                <SkeletonText style={{ width: '40%', height: '1.875rem', marginTop: '0.5rem' }} />
                <SkeletonText style={{ width: '80%', height: '0.75rem', marginTop: '0.5rem' }} />
              </SkeletonCard>
            ))}
          </div>
          <section className="dashboard-section skeleton-section">
            <SkeletonText className="section-title" />
            <div className="charts-grid skeleton-grid">
              <SkeletonCard className="tall">
                <SkeletonText style={{ width: '50%', height: '1rem', marginBottom: '1rem' }} />
                <Skeleton className="skeleton-chart" style={{ height: '240px' }} />
              </SkeletonCard>
              <SkeletonCard className="tall">
                <SkeletonText style={{ width: '50%', height: '1rem', marginBottom: '1rem' }} />
                <div className="skeleton-list">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="skeleton-list-item">
                      <SkeletonText style={{ width: '60%', height: '0.875rem' }} />
                      <Skeleton className="skeleton-bar" />
                    </div>
                  ))}
                </div>
              </SkeletonCard>
            </div>
          </section>
          <div className="card skeleton-card" style={{ marginTop: '24px' }}>
            <div className="card-header skeleton-header">
              <SkeletonText style={{ width: '30%', height: '1rem' }} />
            </div>
            <div className="table-container skeleton-table">
              <div className="skeleton-table-header">
                {[1, 2, 3, 4, 5, 6, 7].map(i => (
                  <Skeleton key={i} className="skeleton-th" />
                ))}
              </div>
              <div className="skeleton-table-body">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(row => (
                  <div key={row} className="skeleton-tr">
                    {[1, 2, 3, 4, 5, 6, 7].map(col => (
                      <Skeleton key={col} className="skeleton-td" />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {variant === 'orders' && (
        <div className="workspace-content" aria-busy="true" aria-label="Loading orders">
          <div className="page-header skeleton">
            <SkeletonText style={{ width: '40%', height: '1.5rem' }} />
            <SkeletonText style={{ width: '60%', height: '1rem' }} />
          </div>
          <Skeleton className="skeleton-input mb-4" style={{ maxWidth: '320px' }} />
          <div className="filter-chips skeleton-chips mb-4">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Skeleton key={i} className="skeleton-chip" />
            ))}
          </div>
          <SkeletonCard>
            <div className="table-container skeleton-table">
              <div className="skeleton-table-header">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                  <Skeleton key={i} className="skeleton-th" />
                ))}
              </div>
              <div className="skeleton-table-body">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(row => (
                  <div key={row} className="skeleton-tr">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(col => (
                      <Skeleton key={col} className="skeleton-td" />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </SkeletonCard>
        </div>
      )}
      {variant === 'customers' && (
        <div className="workspace-content" aria-busy="true" aria-label="Loading customers">
          <div className="page-header skeleton">
            <SkeletonText style={{ width: '40%', height: '1.5rem' }} />
            <SkeletonText style={{ width: '60%', height: '1rem' }} />
          </div>
          <Skeleton className="skeleton-input mb-4" style={{ maxWidth: '320px' }} />
          <SkeletonCard>
            <div className="table-container skeleton-table">
              <div className="skeleton-table-header">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                  <Skeleton key={i} className="skeleton-th" />
                ))}
              </div>
              <div className="skeleton-table-body">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(row => (
                  <div key={row} className="skeleton-tr">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(col => (
                      <Skeleton key={col} className="skeleton-td" />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </SkeletonCard>
        </div>
      )}
      {variant === 'inventory' && (
        <div className="workspace-content" aria-busy="true" aria-label="Loading inventory">
          <div className="page-header skeleton">
            <SkeletonText style={{ width: '40%', height: '1.5rem' }} />
            <SkeletonText style={{ width: '60%', height: '1rem' }} />
          </div>
          <Skeleton className="skeleton-input mb-4" style={{ maxWidth: '320px' }} />
          <SkeletonCard>
            <div className="table-container skeleton-table">
              <div className="skeleton-table-header">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => (
                  <Skeleton key={i} className="skeleton-th" />
                ))}
              </div>
              <div className="skeleton-table-body">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(row => (
                  <div key={row} className="skeleton-tr">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(col => (
                      <Skeleton key={col} className="skeleton-td" />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </SkeletonCard>
        </div>
      )}
      {variant === 'default' && (
        <div className="workspace-content" aria-busy="true" aria-label="Loading">
          <div className="page-header skeleton">
            <SkeletonText style={{ width: '40%', height: '1.5rem' }} />
            <SkeletonText style={{ width: '60%', height: '1rem' }} />
          </div>
          <SkeletonCard>
            <SkeletonText style={{ width: '30%', height: '1rem', marginBottom: '1.5rem' }} />
            <Skeleton style={{ width: '100%', height: '200px' }} />
          </SkeletonCard>
        </div>
      )}
    </div>
  );
}