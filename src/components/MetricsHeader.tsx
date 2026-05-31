'use client';

import { AlertTriangle, TrendingDown, Bug, Users, DollarSign } from 'lucide-react';
import type { DashboardMetrics } from '@/types';
import { formatMrr, dailyBleedRate } from '@/lib/utils';

interface MetricsHeaderProps {
  metrics: DashboardMetrics;
}

export function MetricsHeader({ metrics }: MetricsHeaderProps) {
  const dailyLoss = dailyBleedRate(metrics.totalMrrAtRisk);
  const arrAtRisk = metrics.totalMrrAtRisk * 12;

  const cards = [
    {
      label: 'MRR at Risk',
      value: formatMrr(metrics.totalMrrAtRisk),
      sub: `${formatMrr(arrAtRisk)} ARR annualized`,
      icon: TrendingDown,
      color: 'text-red-400',
      bg: 'bg-red-500/10 border-red-500/20',
      valueColor: 'text-red-300',
    },
    {
      label: 'Daily Revenue Burn',
      value: formatMrr(Math.round(dailyLoss)),
      sub: 'while bugs stay open',
      icon: DollarSign,
      color: 'text-orange-400',
      bg: 'bg-orange-500/10 border-orange-500/20',
      valueColor: 'text-orange-300',
    },
    {
      label: 'Critical Bugs',
      value: `${metrics.criticalBugCount} / ${metrics.activeBugCount}`,
      sub: 'bugs ≥ $50K MRR exposure',
      icon: Bug,
      color: 'text-red-300',
      bg: 'bg-red-600/10 border-red-600/20',
      valueColor: 'text-red-200',
    },
    {
      label: 'Churn Risk Alerts',
      value: metrics.churnRiskAlertCount.toString(),
      sub: 'accounts silent since bug',
      icon: Users,
      color: 'text-yellow-400',
      bg: 'bg-yellow-500/10 border-yellow-500/20',
      valueColor: 'text-yellow-300',
    },
    {
      label: 'Customers Affected',
      value: String(
        [...new Set(
          // unique customers across all bugs — approximated via metrics
          Array(metrics.activeBugCount * 2 + 4).fill(0)
        )].length
      ),
      // rough total for display
      sub: 'paying accounts impacted',
      icon: AlertTriangle,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10 border-purple-500/20',
      valueColor: 'text-purple-300',
    },
  ];

  // Use 4 most important cards; drop the rough-count one
  const displayCards = cards.slice(0, 4);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {displayCards.map(card => (
        <div
          key={card.label}
          className={`rounded-xl border p-5 ${card.bg} flex flex-col gap-2`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 font-medium">{card.label}</span>
            <card.icon className={`w-4 h-4 ${card.color}`} />
          </div>
          <span className={`text-3xl font-bold tracking-tight tabular-nums ${card.valueColor}`}>
            {card.value}
          </span>
          <span className="text-xs text-zinc-500 leading-tight">{card.sub}</span>
        </div>
      ))}
    </div>
  );
}
