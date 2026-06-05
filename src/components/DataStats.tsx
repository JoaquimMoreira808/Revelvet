import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Hourglass } from 'lucide-react';

export interface DataMetric {
  label: string;
  value: number;
  icon: LucideIcon;
  color: string;
  format?: (v: number) => string;
}

interface DataStatsProps {
  metrics: DataMetric[];
  loading: boolean;
}

export function DataStats({ metrics, loading }: DataStatsProps) {
  return (
    <div className="data-stats">
      {metrics.map(stat => (
        <div key={stat.label} className="data-stats__card">
          <div className="data-stats__icon-wrapper" style={{ '--stat-color': stat.color } as React.CSSProperties}>
            <stat.icon size={20} strokeWidth={1.8} />
          </div>
          <div className="data-stats__info">
            <span className="data-stats__label">{stat.label}</span>
            {loading ? (
              <Hourglass className="data-stats__loading-icon" size={24} />
            ) : (
              <AnimatedNumber
                value={stat.value}
                format={stat.format}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format?: (v: number) => string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value === 0) {
      setDisplay(0);
      return;
    }
    const duration = 800;
    const steps = 30;
    const increment = value / steps;
    let current = 0;
    let step = 0;
    const interval = setInterval(() => {
      step++;
      current = Math.min(value, Math.round(increment * step));
      setDisplay(current);
      if (step >= steps) {
        setDisplay(value);
        clearInterval(interval);
      }
    }, duration / steps);
    return () => clearInterval(interval);
  }, [value]);

  return (
    <span className="data-stats__value">
      {format ? format(display) : display}
    </span>
  );
}
