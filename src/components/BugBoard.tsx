'use client';

import { useState, useEffect } from 'react';
import { RefreshCw, Send, LayoutGrid, Target, TrendingUp, Grid3x3, FileText } from 'lucide-react';
import Link from 'next/link';
import type { RevenueImpactBug, DashboardMetrics, TimelineDataPoint } from '@/types';
import { calcPriorityScore } from '@/lib/utils';
import { MetricsHeader } from './MetricsHeader';
import { BugCard } from './BugCard';
import { PriorityMatrix } from './PriorityMatrix';
import { RevenueTimeline } from './RevenueTimeline';
import { RevenueBleedCounter } from './RevenueBleedCounter';
import { AIInsightsPanel } from './AIInsightsPanel';
import { ChurnCountdown } from './ChurnCountdown';
import { CustomerHeatmap } from './CustomerHeatmap';

type SortKey = 'mrr' | 'score' | 'customers' | 'age';
type ViewTab = 'board' | 'matrix' | 'timeline' | 'heatmap';

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
        active ? 'bg-zinc-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

export function BugBoard() {
  const [bugs, setBugs] = useState<RevenueImpactBug[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [timeline, setTimeline] = useState<TimelineDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('score');
  const [activeTab, setActiveTab] = useState<ViewTab>('board');
  const [digestSending, setDigestSending] = useState(false);
  const [digestSent, setDigestSent] = useState(false);

  async function load(showRefresh = false) {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch('/api/bugs');
      const data = await res.json() as {
        bugs: RevenueImpactBug[];
        metrics: DashboardMetrics;
        timeline?: TimelineDataPoint[];
      };
      setBugs(data.bugs);
      setMetrics(data.metrics);
      if (data.timeline) setTimeline(data.timeline);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { load(); }, []);

  const sorted = [...bugs].sort((a, b) => {
    if (sortKey === 'mrr') return b.totalMrrAtRisk - a.totalMrrAtRisk;
    if (sortKey === 'score') return calcPriorityScore(b) - calcPriorityScore(a);
    if (sortKey === 'customers') return b.affectedPayingCustomers.length - a.affectedPayingCustomers.length;
    return new Date(a.firstSeen).getTime() - new Date(b.firstSeen).getTime();
  });

  async function sendDigest() {
    setDigestSending(true);
    await fetch('/api/digest', { method: 'POST' });
    setDigestSending(false);
    setDigestSent(true);
    setTimeout(() => setDigestSent(false), 3000);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-zinc-800/50 animate-pulse" />
          ))}
        </div>
        <div className="h-16 rounded-xl bg-zinc-800/50 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-56 rounded-xl bg-zinc-800/50 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {metrics && <MetricsHeader metrics={metrics} />}
      {metrics && <RevenueBleedCounter totalMrrAtRisk={metrics.totalMrrAtRisk} />}

      {/* Tab + controls row */}
      <div className="flex items-center justify-between mb-5 gap-3 flex-wrap">
        <div className="flex items-center gap-1 bg-zinc-800/80 rounded-lg p-1 border border-zinc-700/50">
          <TabButton
            active={activeTab === 'board'}
            onClick={() => setActiveTab('board')}
            icon={<LayoutGrid className="w-3.5 h-3.5" />}
          >
            Board
          </TabButton>
          <TabButton
            active={activeTab === 'matrix'}
            onClick={() => setActiveTab('matrix')}
            icon={<Target className="w-3.5 h-3.5" />}
          >
            Priority Matrix
          </TabButton>
          <TabButton
            active={activeTab === 'timeline'}
            onClick={() => setActiveTab('timeline')}
            icon={<TrendingUp className="w-3.5 h-3.5" />}
          >
            Timeline
          </TabButton>
          <TabButton
            active={activeTab === 'heatmap'}
            onClick={() => setActiveTab('heatmap')}
            icon={<Grid3x3 className="w-3.5 h-3.5" />}
          >
            Heatmap
          </TabButton>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'board' && (
            <div className="flex items-center gap-1 bg-zinc-800 rounded-lg p-1">
              {(['score', 'mrr', 'customers', 'age'] as SortKey[]).map(k => (
                <button
                  key={k}
                  onClick={() => setSortKey(k)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    sortKey === k ? 'bg-zinc-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {k === 'score' ? 'P-Score' : k === 'mrr' ? 'MRR' : k === 'customers' ? 'Customers' : 'Age'}
                </button>
              ))}
            </div>
          )}
          <Link
            href="/digest"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 transition-colors border border-zinc-700/50"
          >
            <FileText className="w-3.5 h-3.5" />
            Digest
          </Link>
          <button
            onClick={sendDigest}
            disabled={digestSending}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 transition-colors disabled:opacity-50 border border-zinc-700/50"
          >
            <Send className="w-3.5 h-3.5" />
            {digestSent ? 'Sent!' : digestSending ? 'Sending…' : 'Slack Digest'}
          </button>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 transition-colors disabled:opacity-50 border border-zinc-700/50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Board view ─────────────────────────────────── */}
      {activeTab === 'board' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            {sorted.length === 0 ? (
              <div className="text-center py-20 text-zinc-500">
                <p className="text-lg">No revenue-impacting bugs found.</p>
                <p className="text-sm mt-1">All clear — no active errors match paying customers.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sorted.map(bug => <BugCard key={bug.id} bug={bug} />)}
              </div>
            )}
          </div>
          <div className="xl:col-span-1 space-y-5">
            <ChurnCountdown accounts={bugs.flatMap(b => b.churnRiskAccounts)} />
            <AIInsightsPanel bugs={bugs} />
          </div>
        </div>
      )}

      {/* ── Matrix view ────────────────────────────────── */}
      {activeTab === 'matrix' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <PriorityMatrix bugs={bugs} />
          </div>
          <div className="xl:col-span-1">
            <AIInsightsPanel bugs={bugs} />
          </div>
        </div>
      )}

      {/* ── Timeline view ──────────────────────────────── */}
      {activeTab === 'timeline' && (
        <div className="space-y-6">
          <RevenueTimeline data={timeline} />
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sorted.map(bug => <BugCard key={bug.id} bug={bug} />)}
              </div>
            </div>
            <div className="xl:col-span-1">
              <AIInsightsPanel bugs={bugs} />
            </div>
          </div>
        </div>
      )}

      {/* ── Heatmap view ───────────────────────────────── */}
      {activeTab === 'heatmap' && (
        <div className="space-y-6">
          <CustomerHeatmap bugs={bugs} />
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2">
              <ChurnCountdown accounts={bugs.flatMap(b => b.churnRiskAccounts)} />
            </div>
            <div className="xl:col-span-1">
              <AIInsightsPanel bugs={bugs} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
