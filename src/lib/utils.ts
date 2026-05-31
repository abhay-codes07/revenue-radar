import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RevenueImpactBug } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMrr(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value}`;
}

export function formatArr(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  return formatMrr(value);
}

export function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

export function timeAgo(iso: string): string {
  const days = daysSince(iso);
  if (days === 0) return 'today';
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months !== 1 ? 's' : ''} ago`;
}

export function calcPriorityScore(bug: RevenueImpactBug): number {
  // MRR impact: 0-40 pts
  const mrrScore = Math.min(bug.totalMrrAtRisk / 150000, 1) * 40;
  // Churn risk: 0-30 pts (highest churn probability across accounts)
  const maxChurn = bug.churnRiskAccounts.reduce((max, c) => Math.max(max, c.churnProbability), 0);
  const churnScore = maxChurn * 30;
  // Fix effort (inverted): low=20, medium=13, high=5
  const effortMap: Record<string, number> = { low: 20, medium: 13, high: 5 };
  const effortScore = effortMap[bug.fixRoi.effortEstimate] ?? 13;
  // Age urgency: 0-10 pts (capped at 30 days)
  const daysActive = Math.floor((Date.now() - new Date(bug.firstSeen).getTime()) / 86400000);
  const ageScore = Math.min(daysActive / 30, 1) * 10;
  return Math.round(mrrScore + churnScore + effortScore + ageScore);
}

export function getPriorityMeta(score: number): { label: string; color: string; bg: string } {
  if (score >= 60) return { label: 'P0', color: 'text-red-300', bg: 'bg-red-500/20 border-red-500/30' };
  if (score >= 45) return { label: 'P1', color: 'text-orange-300', bg: 'bg-orange-500/20 border-orange-500/30' };
  if (score >= 25) return { label: 'P2', color: 'text-yellow-300', bg: 'bg-yellow-500/20 border-yellow-500/30' };
  return { label: 'P3', color: 'text-zinc-400', bg: 'bg-zinc-700/50 border-zinc-600/30' };
}

export function dailyBleedRate(totalMrrAtRisk: number): number {
  return totalMrrAtRisk / 30;
}
