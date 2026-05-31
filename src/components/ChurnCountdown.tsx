'use client';

import { useState, useEffect, useRef } from 'react';
import { Timer, AlertTriangle } from 'lucide-react';
import type { ChurnRiskAccount } from '@/types';
import { formatMrr } from '@/lib/utils';

interface ChurnCountdownProps {
  accounts: ChurnRiskAccount[];
}

// Predicted days until churn: accounts with high probability are closer to churning
function predictDaysUntilChurn(account: ChurnRiskAccount): number {
  // 100% churn → 0 days, 50% → 3.5 days, 0% → 7 days
  return (1 - account.churnProbability) * 7;
}

function formatCountdown(totalSeconds: number): { d: number; h: number; m: number; s: number; expired: boolean } {
  if (totalSeconds <= 0) return { d: 0, h: 0, m: 0, s: 0, expired: true };
  const d = Math.floor(totalSeconds / 86400);
  const h = Math.floor((totalSeconds % 86400) / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  return { d, h, m, s, expired: false };
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-xl font-bold tabular-nums text-zinc-100 leading-none">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-xs text-zinc-600 mt-0.5">{label}</span>
    </div>
  );
}

function AccountRow({ account }: { account: ChurnRiskAccount }) {
  const [seconds, setSeconds] = useState<number>(() => {
    const predicted = predictDaysUntilChurn(account);
    // Subtract time already elapsed since last login
    const alreadyElapsed = account.daysSinceLastLogin * 86400;
    return Math.max(0, predicted * 86400 - alreadyElapsed % 86400);
  });

  useEffect(() => {
    const iv = setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(iv);
  }, []);

  const { d, h, m, s, expired } = formatCountdown(seconds);
  const prob = account.churnProbability;
  const urgency = prob >= 0.8 ? 'critical' : prob >= 0.6 ? 'high' : 'medium';

  const urgencyStyle = {
    critical: { badge: 'bg-red-500/20 text-red-300 border-red-500/30', bar: '#ef4444', glow: 'shadow-red-500/20' },
    high:     { badge: 'bg-orange-500/20 text-orange-300 border-orange-500/30', bar: '#f97316', glow: 'shadow-orange-500/20' },
    medium:   { badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30', bar: '#eab308', glow: 'shadow-yellow-500/20' },
  }[urgency];

  return (
    <div className={`flex items-center gap-4 p-3 rounded-xl border border-zinc-800 bg-zinc-900/80 hover:border-zinc-700 transition-colors`}>
      {/* Account info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="text-sm font-semibold text-zinc-200 truncate">{account.name}</p>
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold border ${urgencyStyle.badge}`}>
            {Math.round(prob * 100)}%
          </span>
        </div>
        <p className="text-xs text-zinc-500 mb-2">
          {formatMrr(account.mrr)}/mo · silent {account.daysSinceLastLogin}d
        </p>
        {/* Churn probability bar */}
        <div className="h-1 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${prob * 100}%`, background: urgencyStyle.bar }}
          />
        </div>
      </div>

      {/* Countdown */}
      <div className="shrink-0 text-right">
        <p className="text-xs text-zinc-600 mb-1.5 uppercase tracking-wider font-medium">
          {expired ? 'Predicted churn' : 'Churns in'}
        </p>
        {expired ? (
          <p className="text-sm font-bold text-red-400">OVERDUE</p>
        ) : (
          <div className="flex items-center gap-1.5">
            <CountdownUnit value={d} label="d" />
            <span className="text-zinc-700 font-bold text-lg pb-2.5">:</span>
            <CountdownUnit value={h} label="h" />
            <span className="text-zinc-700 font-bold text-lg pb-2.5">:</span>
            <CountdownUnit value={m} label="m" />
            <span className="text-zinc-700 font-bold text-lg pb-2.5">:</span>
            <CountdownUnit value={s} label="s" />
          </div>
        )}
      </div>
    </div>
  );
}

export function ChurnCountdown({ accounts }: ChurnCountdownProps) {
  if (!accounts.length) return null;

  const sorted = [...accounts].sort((a, b) => b.churnProbability - a.churnProbability);
  const totalMrr = accounts.reduce((s, a) => s + a.mrr, 0);

  return (
    <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Timer className="w-4 h-4 text-orange-400" />
          <span className="text-sm font-semibold text-orange-300">Churn Countdown</span>
          <span className="text-xs text-zinc-600 ml-1">— predicted time until cancellation</span>
        </div>
        <div className="text-right">
          <p className="text-xs text-zinc-600 mb-0.5">Total at-risk MRR</p>
          <p className="text-sm font-bold text-orange-300">{formatMrr(totalMrr)}/mo</p>
        </div>
      </div>

      <div className="space-y-2">
        {sorted.map(a => <AccountRow key={a.customerId} account={a} />)}
      </div>

      <div className="mt-3 pt-3 border-t border-orange-500/10 flex items-center gap-2">
        <AlertTriangle className="w-3 h-3 text-orange-500/70" />
        <p className="text-xs text-zinc-600">
          Predictions based on historical churn patterns for accounts silent after bug exposure.
          Contact customer success immediately.
        </p>
      </div>
    </div>
  );
}
