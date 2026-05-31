'use client';

import { useState, useEffect, useRef } from 'react';
import { Brain, RefreshCw, Sparkles } from 'lucide-react';
import type { RevenueImpactBug } from '@/types';
import { formatMrr } from '@/lib/utils';

interface AIInsightsPanelProps {
  bugs: RevenueImpactBug[];
}

function renderInsights(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    if (line.startsWith('**') && line.includes('**', 2)) {
      const cleaned = line.replace(/\*\*(.*?)\*\*/g, '$1');
      const isP1 = cleaned.toLowerCase().includes('fix now') || cleaned.toLowerCase().includes('immediate');
      const isP2 = cleaned.toLowerCase().includes('quick win');
      const color = isP1 ? 'text-red-300' : isP2 ? 'text-green-300' : 'text-yellow-300';
      return (
        <p key={i} className={`font-bold text-sm mt-3 first:mt-0 ${color}`}>{cleaned}</p>
      );
    }
    if (line.trim() === '') return <br key={i} />;
    return <p key={i} className="text-sm text-zinc-300 leading-relaxed">{line}</p>;
  });
}

export function AIInsightsPanel({ bugs }: AIInsightsPanelProps) {
  const [insights, setInsights] = useState('');
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const hasFetched = useRef(false);

  async function fetchInsights() {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setInsights('');

    try {
      const res = await fetch('/api/insights', {
        signal: abortRef.current.signal,
      });

      if (!res.body) {
        setInsights(staticFallback(bugs));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') continue;
          try {
            const { text } = JSON.parse(payload) as { text: string };
            setInsights(prev => prev + text);
          } catch {
            // ignore parse errors on partial chunks
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setInsights(staticFallback(bugs));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetchInsights();
    }
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalMrr = bugs.reduce((s, b) => s + b.totalMrrAtRisk, 0);

  return (
    <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-violet-500/20 flex items-center justify-center">
            <Brain className="w-3.5 h-3.5 text-violet-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-violet-300 leading-none">AI Revenue Intelligence</p>
            <p className="text-xs text-zinc-600 mt-0.5">Claude analysis</p>
          </div>
          {loading && (
            <span className="flex gap-1 items-end ml-1 pb-0.5">
              {[0, 150, 300].map(delay => (
                <span
                  key={delay}
                  className="w-1 h-1 rounded-full bg-violet-400 animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </span>
          )}
        </div>
        <button
          onClick={fetchInsights}
          disabled={loading}
          title="Refresh AI analysis"
          className="text-zinc-600 hover:text-zinc-400 transition-colors disabled:opacity-30"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Context line */}
      <div className="flex items-center gap-1.5 mb-4 px-2.5 py-1.5 rounded-lg bg-zinc-800/50 border border-zinc-700/50">
        <Sparkles className="w-3 h-3 text-violet-400 shrink-0" />
        <p className="text-xs text-zinc-500">
          Analyzing {bugs.length} bugs · {formatMrr(totalMrr)} MRR exposed
        </p>
      </div>

      <div className="flex-1">
        {loading && !insights && (
          <div className="space-y-2">
            {[90, 75, 85, 60].map((w, i) => (
              <div key={i} className={`h-3 rounded bg-zinc-800 animate-pulse`} style={{ width: `${w}%` }} />
            ))}
            <p className="text-xs text-zinc-600 italic mt-3">Analyzing revenue impact...</p>
          </div>
        )}

        {insights && (
          <div className="space-y-0.5">
            {renderInsights(insights)}
            {loading && (
              <span className="inline-block w-0.5 h-4 bg-violet-400 animate-pulse ml-0.5 align-middle" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function staticFallback(bugs: RevenueImpactBug[]): string {
  const sorted = [...bugs].sort((a, b) => b.totalMrrAtRisk - a.totalMrrAtRisk);
  const top = sorted[0];
  const quickWin = bugs
    .filter(b => b.fixRoi.effortEstimate === 'low')
    .sort((a, b) => b.totalMrrAtRisk - a.totalMrrAtRisk)[0] ?? sorted[1];
  const churnCount = bugs.flatMap(b => b.churnRiskAccounts).length;
  const totalMrr = bugs.reduce((s, b) => s + b.totalMrrAtRisk, 0);

  return [
    `**1. FIX NOW: ${top?.errorTitle?.slice(0, 45) ?? 'Top bug'}**`,
    `Highest revenue exposure at ${formatMrr(top?.totalMrrAtRisk ?? 0)}/mo. ${top?.churnRiskAccounts.length ?? 0} account(s) showing login drop-off — churn risk escalating daily.`,
    '',
    `**2. QUICK WIN: ${quickWin?.errorTitle?.slice(0, 45) ?? 'Low-effort fix'}**`,
    `Low effort fix protecting ${formatMrr(quickWin?.totalMrrAtRisk ?? 0)}/mo MRR. Best revenue-per-engineering-hour ratio of all open bugs — likely resolvable in one sprint.`,
    '',
    `**3. WATCH: Churn escalation risk**`,
    `${churnCount} accounts have gone silent since bugs appeared. At current trajectory, expected monthly churn could reach ${formatMrr(Math.round(totalMrr * 0.15))} — direct customer outreach recommended within 48h.`,
  ].join('\n');
}
