'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, ExternalLink, AlertTriangle, Users, Clock, TrendingDown,
  Zap, Brain, Wrench, ChevronRight, CircleCheck, Search, LoaderCircle,
} from 'lucide-react';
import type { RevenueImpactBug, Playbook } from '@/types';
import { formatMrr, formatArr, timeAgo, daysSince, calcPriorityScore, getPriorityMeta } from '@/lib/utils';
import { RiskBadge } from './RiskBadge';
import { FixRoiSimulator } from './FixRoiSimulator';
import { OutreachPanel } from './OutreachPanel';
import { SparkLine } from './SparkLine';

interface IncidentDetailProps {
  id: string;
}

export function IncidentDetail({ id }: IncidentDetailProps) {
  const [bug, setBug] = useState<RevenueImpactBug | null>(null);
  const [aiSummary, setAiSummary] = useState('');
  const [loading, setLoading] = useState(true);
  const [playbook, setPlaybook] = useState<Playbook | null>(null);
  const [playbookLoading, setPlaybookLoading] = useState(false);
  const [playbookError, setPlaybookError] = useState('');

  useEffect(() => {
    fetch(`/api/incident/${id}`)
      .then(r => r.json())
      .then(data => {
        setBug(data.bug as RevenueImpactBug);
        setAiSummary(data.aiSummary as string);
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function loadPlaybook() {
    if (!bug) return;
    setPlaybookLoading(true);
    setPlaybookError('');
    try {
      const res = await fetch(`/api/playbook/${bug.id}`);
      const data = await res.json() as { playbook?: Playbook; error?: string };
      if (data.playbook) setPlaybook(data.playbook);
      else setPlaybookError(data.error ?? 'Failed to generate playbook');
    } catch {
      setPlaybookError('Network error — please try again');
    } finally {
      setPlaybookLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 animate-pulse">
        <div className="h-8 bg-zinc-800 rounded w-32" />
        <div className="h-12 bg-zinc-800 rounded" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-zinc-800 rounded-xl" />)}
        </div>
        <div className="h-28 bg-zinc-800 rounded-xl" />
        <div className="h-36 bg-zinc-800 rounded-xl" />
      </div>
    );
  }

  if (!bug) {
    return (
      <div className="text-center py-20">
        <p className="text-zinc-400">Incident not found.</p>
        <Link href="/" className="text-blue-400 hover:underline mt-2 block">
          ← Back to dashboard
        </Link>
      </div>
    );
  }

  const score = calcPriorityScore(bug);
  const { label: pLabel, color: pColor, bg: pBg } = getPriorityMeta(score);
  const maxChurn = bug.churnRiskAccounts.reduce((m, c) => Math.max(m, c.churnProbability), 0);

  return (
    <div className="max-w-4xl mx-auto">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-zinc-200 mb-6 text-sm transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to dashboard
      </Link>

      {/* Title section */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <RiskBadge level={bug.riskLevel} />
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border ${pBg} ${pColor}`}>
            {pLabel} · P-Score {score}
          </span>
          {bug.churnRiskAccounts.length > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
              ⚠ {bug.churnRiskAccounts.length} Churn Risk Account{bug.churnRiskAccounts.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <h1 className="text-xl font-bold text-zinc-100 leading-snug mb-1">{bug.errorTitle}</h1>
        <p className="text-zinc-500 font-mono text-sm">{bug.filePath}</p>
      </div>

      {/* Impact metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat icon={TrendingDown} color="text-red-400" bg="bg-red-500/10 border-red-500/20" label="MRR at Risk" value={formatMrr(bug.totalMrrAtRisk)} />
        <Stat icon={Users} color="text-blue-400" bg="bg-blue-500/10 border-blue-500/20" label="Paying Customers" value={String(bug.affectedPayingCustomers.length)} />
        <Stat icon={Clock} color="text-yellow-400" bg="bg-yellow-500/10 border-yellow-500/20" label="Active For" value={`${daysSince(bug.firstSeen)}d`} />
        <Stat icon={Zap} color="text-orange-400" bg="bg-orange-500/10 border-orange-500/20" label="Error Events" value={bug.eventCount.toLocaleString()} />
      </div>

      {/* Max churn bar */}
      {maxChurn > 0 && (
        <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-purple-300">Peak Churn Risk</span>
            <span className="text-lg font-bold text-purple-300 tabular-nums">{Math.round(maxChurn * 100)}%</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${maxChurn * 100}%`,
                background: 'linear-gradient(to right, #a855f7, #ef4444)',
              }}
            />
          </div>
          <p className="text-xs text-zinc-500 mt-2">
            {bug.churnRiskAccounts[0]?.name} — {bug.churnRiskAccounts[0]?.daysSinceLastLogin} days silent
          </p>
        </div>
      )}

      {/* AI Summary */}
      {aiSummary && (
        <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-4 h-4 text-violet-400" />
            <span className="text-sm font-semibold text-violet-300">AI Business Impact Analysis</span>
          </div>
          <p className="text-zinc-300 text-sm leading-relaxed">{aiSummary}</p>
        </div>
      )}

      {/* Error velocity sparkline */}
      {bug.eventHistory && bug.eventHistory.length >= 2 && (
        <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5 mb-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-300">Error Velocity (7 days)</h2>
            <span className={`text-xs font-medium ${
              bug.eventHistory[bug.eventHistory.length - 1] > bug.eventHistory[0]
                ? 'text-red-400' : 'text-green-400'
            }`}>
              {bug.eventHistory[bug.eventHistory.length - 1] > bug.eventHistory[0]
                ? '↑ Accelerating — escalate priority'
                : '↓ Slowing — monitor closely'}
            </span>
          </div>
          <div className="mt-4 flex items-end gap-3">
            <SparkLine data={bug.eventHistory} width={300} height={56} />
            <div className="text-xs text-zinc-500 space-y-1">
              <p>Peak: <span className="text-zinc-300 font-medium">{Math.max(...bug.eventHistory).toLocaleString()}</span>/day</p>
              <p>Latest: <span className="text-zinc-300 font-medium">{bug.eventHistory[bug.eventHistory.length - 1].toLocaleString()}</span>/day</p>
              <p>Total 7d: <span className="text-zinc-300 font-medium">{bug.eventHistory.reduce((s, v) => s + v, 0).toLocaleString()}</span></p>
            </div>
          </div>
          <div className="mt-3 flex justify-between text-xs text-zinc-600">
            <span>7 days ago</span>
            <span>Today</span>
          </div>
        </div>
      )}

      {/* Fix ROI Delay Simulator */}
      <FixRoiSimulator bug={bug} />

      {/* Fix ROI */}
      <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5 mb-6">
        <h2 className="text-sm font-semibold text-zinc-300 mb-4">Fix ROI Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
          <RoiItem label="MRR Preserved" value={formatMrr(bug.fixRoi.mrrPreserved)} />
          <RoiItem label="Churn Probability" value={`${Math.round(bug.fixRoi.estimatedChurnProbability * 100)}%`} />
          <RoiItem label="ARR Lost If Unfixed" value={formatArr(bug.fixRoi.expectedArrLossIfUnfixed)} highlight />
        </div>
        <div className="pt-3 border-t border-zinc-800 flex items-center gap-3">
          <span className="text-xs text-zinc-500">Fix effort estimate:</span>
          <span
            className={`text-xs font-bold ${
              bug.fixRoi.effortEstimate === 'low'
                ? 'text-green-400'
                : bug.fixRoi.effortEstimate === 'medium'
                ? 'text-yellow-400'
                : 'text-red-400'
            }`}
          >
            {bug.fixRoi.effortEstimate.toUpperCase()}
          </span>
        </div>
      </div>

      {/* ── Fix Playbook ─────────────────────────────── */}
      <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-zinc-400" />
            <h2 className="text-sm font-semibold text-zinc-300">Fix Playbook</h2>
          </div>
          {!playbook && !playbookLoading && (
            <button
              onClick={loadPlaybook}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 transition-colors border border-zinc-700"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              Generate Playbook
            </button>
          )}
        </div>

        {!playbook && !playbookLoading && !playbookError && (
          <p className="text-xs text-zinc-600 italic">
            Click &quot;Generate Playbook&quot; to get AI-powered fix guidance — root cause hypothesis, investigation steps, and verification plan.
          </p>
        )}

        {playbookLoading && (
          <div className="flex items-center gap-3 py-4">
            <LoaderCircle className="w-4 h-4 text-zinc-500 animate-spin" />
            <p className="text-sm text-zinc-500 italic">Generating fix playbook with Claude…</p>
          </div>
        )}

        {playbookError && (
          <p className="text-sm text-red-400">{playbookError}</p>
        )}

        {playbook && (
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <Search className="w-3.5 h-3.5 text-zinc-500" />
                <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">Root Cause Hypothesis</p>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed pl-5">{playbook.rootCause}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">Affected Services</p>
              <div className="flex flex-wrap gap-2 pl-0">
                {playbook.affectedServices.map((s, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-xs text-zinc-300">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">Investigation Steps</p>
              <ol className="space-y-1.5">
                {playbook.investigationSteps.map((step, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-zinc-300">
                    <span className="text-zinc-600 shrink-0 font-mono text-xs mt-0.5">{i + 1}.</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-1.5">Fix Recommendation</p>
              <p className="text-sm text-zinc-300 leading-relaxed">{playbook.fixRecommendation}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">Verification Steps</p>
              <ol className="space-y-1.5">
                {playbook.verificationSteps.map((step, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-zinc-300">
                    <CircleCheck className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-3 border-t border-zinc-800 flex items-center justify-between text-xs">
              <span className="text-zinc-500">
                Suggested owner: <span className="text-zinc-300 font-medium">{playbook.suggestedOwner}</span>
              </span>
              <span className="text-zinc-500">
                Est. time: <span className="text-green-400 font-medium">{playbook.timeEstimate}</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Affected customers */}
      <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5 mb-6">
        <h2 className="text-sm font-semibold text-zinc-300 mb-4">
          Affected Paying Customers ({bug.affectedPayingCustomers.length})
        </h2>
        <div className="space-y-0">
          {bug.affectedPayingCustomers.map(c => {
            const isAtRisk = bug.churnRiskAccounts.some(r => r.customerId === c.customerId);
            return (
              <div
                key={c.customerId}
                className={`flex items-center justify-between py-2.5 border-b border-zinc-800 last:border-0 ${isAtRisk ? 'pl-2 border-l-2 border-l-purple-500/40' : ''}`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-zinc-200">{c.name}</p>
                    {isAtRisk && (
                      <span className="text-xs text-purple-400 font-medium">⚠ churn risk</span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500">{c.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-zinc-200">
                    {formatMrr(c.mrr)}<span className="text-zinc-500 font-normal">/mo</span>
                  </p>
                  {c.lastLoginAt && (
                    <p className={`text-xs ${daysSince(c.lastLoginAt) > daysSince(bug.firstSeen) ? 'text-red-400' : 'text-zinc-500'}`}>
                      Last seen {timeAgo(c.lastLoginAt)}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Churn risk accounts */}
      {bug.churnRiskAccounts.length > 0 && (
        <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-5 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-semibold text-purple-300">Churn Risk Accounts</h2>
          </div>
          <p className="text-xs text-zinc-500 mb-4">
            These accounts have not logged in since this bug first appeared.
          </p>
          <div className="space-y-0">
            {bug.churnRiskAccounts.map(c => (
              <div key={c.customerId} className="flex items-center justify-between py-2.5 border-b border-purple-500/10 last:border-0">
                <div>
                  <p className="text-sm font-medium text-zinc-200">{c.name}</p>
                  <p className="text-xs text-zinc-500">Silent for {c.daysSinceLastLogin}d · {c.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-zinc-200">
                    {formatMrr(c.mrr)}<span className="text-zinc-500 font-normal">/mo</span>
                  </p>
                  <p className="text-xs text-purple-400 font-semibold">{Math.round(c.churnProbability * 100)}% churn risk</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customer Outreach */}
      {bug.churnRiskAccounts.length > 0 && (
        <OutreachPanel accounts={bug.churnRiskAccounts} bugId={bug.id} />
      )}

      {/* Linked issues */}
      {(bug.githubIssue || bug.linearTicket) && (
        <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5">
          <h2 className="text-sm font-semibold text-zinc-300 mb-4">Linked Issues</h2>
          <div className="space-y-2">
            {bug.githubIssue && (
              <a
                href={bug.githubIssue.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800 hover:bg-zinc-750 transition-colors group"
              >
                <span className="text-xs font-bold text-zinc-400 w-5 text-center">GH</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-zinc-200 truncate">{bug.githubIssue.title}</p>
                  <p className="text-xs text-zinc-500">
                    #{bug.githubIssue.number} · {bug.githubIssue.state}
                    {bug.githubIssue.assignee ? ` · ${bug.githubIssue.assignee}` : ''}
                  </p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 shrink-0" />
              </a>
            )}
            {bug.linearTicket && (
              <a
                href={bug.linearTicket.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800 hover:bg-zinc-750 transition-colors group"
              >
                <span className="text-xs font-bold text-zinc-400 w-5 text-center">L</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-zinc-200 truncate">{bug.linearTicket.title}</p>
                  <p className="text-xs text-zinc-500">
                    {bug.linearTicket.id} · {bug.linearTicket.priority}
                    {bug.linearTicket.assignee ? ` · ${bug.linearTicket.assignee}` : ''}
                  </p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 shrink-0" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({
  icon: Icon,
  color,
  bg,
  label,
  value,
}: {
  icon: React.ElementType;
  color: string;
  bg: string;
  label: string;
  value: string;
}) {
  return (
    <div className={`rounded-xl border p-4 ${bg}`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-zinc-500">{label}</span>
        <Icon className={`w-4 h-4 ${color}`} />
      </div>
      <span className={`text-2xl font-bold tabular-nums ${color}`}>{value}</span>
    </div>
  );
}

function RoiItem({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <p className="text-xs text-zinc-500 mb-1">{label}</p>
      <p className={`text-xl font-bold tabular-nums ${highlight ? 'text-red-300' : 'text-zinc-200'}`}>{value}</p>
    </div>
  );
}
