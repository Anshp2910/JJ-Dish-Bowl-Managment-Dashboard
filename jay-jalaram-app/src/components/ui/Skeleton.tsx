interface SkeletonProps {
  variant?: 'text' | 'circular' | 'rectangular' | 'kpi' | 'table-row';
  width?: string | number;
  height?: string | number;
  className?: string;
  animation?: 'pulse' | 'wave' | 'none';
}

export function Skeleton({
  variant = 'text',
  width,
  height,
  className = '',
  animation = 'pulse',
}: SkeletonProps) {
  const baseStyles: React.CSSProperties = {
    background: 'linear-gradient(90deg, var(--bg-subtle) 25%, var(--bg-muted) 50%, var(--bg-subtle) 75%)',
    backgroundSize: '200% 100%',
    borderRadius: variant === 'circular' ? '50%' : variant === 'text' ? '4px' : '8px',
    animation: animation === 'pulse' ? 'skeleton-pulse 1.5s ease-in-out infinite' :
               animation === 'wave' ? 'skeleton-wave 1.5s ease-in-out infinite' : 'none',
  };

  const variantStyles: Record<string, React.CSSProperties> = {
    text: { height: height ?? 16, width: width ?? '100%', minWidth: 60 },
    circular: { width: width ?? 40, height: height ?? 40 },
    rectangular: { width: width ?? '100%', height: height ?? 120 },
    kpi: { width: '100%', height: 32 },
    'table-row': { width: '100%', height: 48 },
  };

  return (
    <div
      className={`skeleton ${className}`}
      style={{ ...baseStyles, ...variantStyles[variant], ...(width ? { width } : {}), ...(height ? { height } : {}) }}
      aria-hidden="true"
    />
  );
}

export function SkeletonKPI() {
  return (
    <div className="kpi-card skeleton-card" aria-hidden="true">
      <Skeleton variant="text" width="60%" />
      <Skeleton variant="kpi" />
      <Skeleton variant="text" width="80%" />
      <Skeleton variant="circular" width={40} height={40} />
    </div>
  );
}

export function SkeletonTable(rows = 5, columns = 8) {
  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            {Array.from({ length: columns }, (_, i) => (
              <th key={i}><Skeleton variant="text" width="80%" /></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row}>
              {Array.from({ length: columns }, (_, col) => (
                <td key={col}><Skeleton variant="text" width="90%" /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="chart-card skeleton-card" aria-hidden="true">
      <div className="chart-card-header">
        <Skeleton variant="text" width="40%" />
      </div>
      <div className="chart-container" style={{ height: 200 }}>
        <Skeleton variant="rectangular" width="100%" height="100%" animation="wave" />
      </div>
    </div>
  );
}

export function SkeletonTopRented(count = 6) {
  return (
    <div className="chart-card skeleton-card" aria-hidden="true">
      <div className="chart-card-header">
        <Skeleton variant="text" width="40%" />
      </div>
      <div className="top-rented-list">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="top-rented-item">
            <div className="top-rented-header">
              <Skeleton variant="text" width="60%" />
              <Skeleton variant="text" width="30%" />
            </div>
            <div className="top-rented-bar">
              <Skeleton variant="rectangular" width={`${60 + i * 5}%`} height={8} animation="wave" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}