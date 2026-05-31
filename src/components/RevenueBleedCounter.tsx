'use client';

import { useState, useEffect, useRef } from 'react';
import { Flame } from 'lucide-react';
import { dailyBleedRate } from '@/lib/utils';

interface RevenueBleedCounterProps {
  totalMrrAtRisk: number;
}

export function RevenueBleedCounter({ totalMrrAtRisk }: RevenueBleedCounterProps) {
  const [lostSinceOpen, setLostSinceOpen] = useState(0);
  const startRef = useRef(Date.now());
  const ratePerSecond = dailyBleedRate(totalMrrAtRisk) / 86400;

  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = (Date.now() - startRef.current) / 1000;
      setLostSinceOpen(elapsed * ratePerSecond);
    }, 100);
    return () => clearInterval(interval);
  }, [ratePerSecond]);

  const dailyRate = dailyBleedRate(totalMrrAtRisk);
  const hourlyRate = dailyRate / 24;
  const minuteRate = hourlyRate / 60;

  return (
    <div className="rounded-xl border border-red-500/25 bg-gradient-to-r from-red-500/5 to-transparent px-5 py-4 mb-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-full bg-red-500/15 flex items-center justify-center">
            <Flame className="w-4 h-4 text-red-400" />
            <span className="absolute inset-0 rounded-full bg-red-500/10 animate-ping" />
          </div>
          <div>
            <p className="text-xs text-red-400/80 font-semibold uppercase tracking-widest mb-0.5">Revenue Bleeding</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-red-300 tracking-tight tabular-nums">
                ${dailyRate.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
              <span className="text-sm text-red-400/60 font-medium">/day</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-8">
          <div className="text-right">
            <p className="text-zinc-600 text-xs mb-0.5">Per hour</p>
            <p className="text-zinc-300 font-bold tabular-nums">${hourlyRate.toFixed(0)}</p>
          </div>
          <div className="text-right">
            <p className="text-zinc-600 text-xs mb-0.5">Per minute</p>
            <p className="text-zinc-300 font-bold tabular-nums">${minuteRate.toFixed(2)}</p>
          </div>
          <div className="text-right border-l border-zinc-800 pl-8">
            <p className="text-zinc-500 text-xs mb-0.5">Lost since you opened this page</p>
            <p className="text-xl font-bold text-red-300 font-mono tabular-nums">
              +${lostSinceOpen.toFixed(2)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
