import type { RiskLevel } from '@/types';
import { cn } from '@/lib/utils';

const CONFIG: Record<RiskLevel, { label: string; className: string }> = {
  critical: { label: 'CRITICAL', className: 'bg-red-500/20 text-red-300 border-red-500/40' },
  high:     { label: 'HIGH',     className: 'bg-orange-500/20 text-orange-300 border-orange-500/40' },
  medium:   { label: 'MEDIUM',   className: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' },
  low:      { label: 'LOW',      className: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/40' },
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  const { label, className } = CONFIG[level];
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border tracking-wider', className)}>
      {label}
    </span>
  );
}
