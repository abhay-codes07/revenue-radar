'use client';

import Link from 'next/link';
import { Clock, Users, GitBranch, ExternalLink, TrendingDown, Zap } from 'lucide-react';
import type { RevenueImpactBug } from '@/types';
import { formatMrr, formatArr, timeAgo, calcPriorityScore, getPriorityMeta, dailyBleedRate } from '@/lib/utils';
import { RiskBadge } from './RiskBadge';
import { SparkLine } from './SparkLine';

interface BugCardProps {
  bug: RevenueImpactBug;
}

export function BugCard({ bug }: BugCardProps) {
  const score = calcPriorityScore(bug);
  const { label: pLabel, color: pColor, bg: pBg } = getPriorityMeta(score);
  const dailyLoss = dailyBleedRate(bug.totalMrrAtRisk);
  const maxChurn = bug.churnRiskAccounts.reduce(
    (max, c) => Math.max(max, c.churnProbability),
    0
  );

  const borderColor = {
    critical: 'border-red-500/40 hover:border-red-500/70',
    high:     'border-orange-500/30 hover:border-orange-500/60',
    medium:   'border-yellow-500/20 hover:border-yellow-500/50',
    low:      'border-zinc-700 hover:border-zinc-500',
  }[bug.riskLevel];

  return (
    <Link href={`/incident/${bug.id}`} className="block h-full">
      <div className={`rounded-xl border bg-zinc-900 p-5 transition-all cursor-pointer group h-full flex flex-col ${borderColor}`}>

        {/* Header: risk badge + priority score + external link */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <RiskBadge level={bug.riskLevel} />
            {bug.churnRiskAccounts.length > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                ⚠ {bug.churnRiskAccounts.length} Churn Risk
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border ${pBg} ${pColor}`}>
              {pLabel}
              <span className="opacity-70">·</span>
              {score}
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 shrink-0 transition-colors" />
          </div>
        </div>

        {/* Title + file */}
        <h3 className="text-zinc-100 font-semibold text-sm leading-snug mb-1 line-clamp-2">
          {bug.errorTitle}
        </h3>
        <p className="text-zinc-500 text-xs font-mono mb-4 truncate">{bug.filePath}</p>

        {/* Revenue impact */}
        <div className="flex items-baseline gap-1.5 mb-1">
          <TrendingDown className="w-4 h-4 text-red-400 shrink-0" />
          <span className="text-2xl font-bold text-red-300 tracking-tight">
            {formatMrr(bug.totalMrrAtRisk)}
          </span>
          <span className="text-xs text-zinc-500">MRR at risk</span>
        </div>
        <p className="text-xs text-red-400/60 mb-3">
          ~{formatMrr(Math.round(dailyLoss))}/day burning
        </p>

        {/* Churn probability bar */}
        {maxChurn > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-zinc-500">Max churn probability</span>
              <span className="text-purple-400 font-semibold tabular-nums">
                {Math.round(maxChurn * 100)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${maxChurn * 100}%`,
                  background: `linear-gradient(to right, #eab308, #ef4444)`,
                }}
              />
            </div>
          </div>
        )}

        {/* Sparkline */}
        {bug.eventHistory && bug.eventHistory.length >= 2 && (
          <div className="mb-3 flex items-center gap-2">
            <SparkLine data={bug.eventHistory} width={80} height={22} />
            <span className="text-xs text-zinc-600">
              {bug.eventHistory[bug.eventHistory.length - 1] > bug.eventHistory[0]
                ? '↑ accelerating'
                : bug.eventHistory[bug.eventHistory.length - 1] < bug.eventHistory[0]
                ? '↓ slowing down'
                : '→ stable'}
            </span>
          </div>
        )}

        {/* Meta row */}
        <div className="flex items-center gap-3 text-xs text-zinc-500 flex-wrap mt-auto">
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {bug.affectedPayingCustomers.length} customer{bug.affectedPayingCustomers.length !== 1 ? 's' : ''}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {timeAgo(bug.firstSeen)}
          </span>
          <span className="flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" />
            {bug.eventCount.toLocaleString()}
          </span>
          {bug.githubIssue && (
            <span className="flex items-center gap-1">
              <GitBranch className="w-3.5 h-3.5" />
              #{bug.githubIssue.number}
            </span>
          )}
        </div>

        {/* Fix ROI strip */}
        <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between text-xs">
          <span className="text-zinc-500">
            ARR saved if fixed:{' '}
            <span className="text-green-400 font-semibold">
              {formatArr(bug.fixRoi.expectedArrLossIfUnfixed)}
            </span>
          </span>
          <span
            className={`font-semibold ${
              bug.fixRoi.effortEstimate === 'low'
                ? 'text-green-400'
                : bug.fixRoi.effortEstimate === 'medium'
                ? 'text-yellow-400'
                : 'text-red-400'
            }`}
          >
            {bug.fixRoi.effortEstimate} effort
          </span>
        </div>
      </div>
    </Link>
  );
}
