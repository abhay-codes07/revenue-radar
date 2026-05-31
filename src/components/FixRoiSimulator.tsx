'use client';

import { useState, useMemo } from 'react';
import { Clock, TrendingDown, DollarSign } from 'lucide-react';
import type { RevenueImpactBug } from '@/types';
import { formatArr, formatMrr, dailyBleedRate } from '@/lib/utils';

interface FixRoiSimulatorProps {
  bug: RevenueImpactBug;
}

function calcLossAtDelay(bug: RevenueImpactBug, days: number): number {
  // Exponential accumulation: loss front-loads as at-risk accounts churn early
  const k = 0.09;
  return bug.fixRoi.expectedArrLossIfUnfixed * (1 - Math.exp(-k * days));
}

const MARKS = [0, 7, 14, 21, 30];

export function FixRoiSimulator({ bug }: FixRoiSimulatorProps) {
  const [delay, setDelay] = useState(7);

  const { arrLoss, mrrBleeding, saveByActingNow, pct } = useMemo(() => {
    const arrLoss = calcLossAtDelay(bug, delay);
    const mrrBleeding = dailyBleedRate(bug.totalMrrAtRisk) * delay;
    const saveByActingNow = bug.fixRoi.expectedArrLossIfUnfixed - arrLoss;
    const pct = (arrLoss / bug.fixRoi.expectedArrLossIfUnfixed) * 100;
    return { arrLoss, mrrBleeding, saveByActingNow, pct };
  }, [bug, delay]);

  const urgencyColor =
    delay === 0 ? 'text-green-400' :
    delay <= 3 ? 'text-emerald-400' :
    delay <= 7 ? 'text-yellow-400' :
    delay <= 14 ? 'text-orange-400' : 'text-red-400';

  const urgencyLabel =
    delay === 0 ? 'Fix now — zero loss' :
    delay <= 3 ? 'Act this week' :
    delay <= 7 ? 'Losing fast' :
    delay <= 14 ? 'Significant damage' : 'Near-total loss';

  const barGradient = `linear-gradient(to right, #22c55e, #eab308 40%, #f97316 70%, #ef4444)`;
  const sliderFill = `linear-gradient(to right, #ef4444 0%, #ef4444 ${(delay / 30) * 100}%, #3f3f46 ${(delay / 30) * 100}%, #3f3f46 100%)`;

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5 mb-6">
      <div className="flex items-center gap-2 mb-5">
        <Clock className="w-4 h-4 text-zinc-400" />
        <h2 className="text-sm font-semibold text-zinc-300">Cost-of-Delay Simulator</h2>
        <span className="text-xs text-zinc-600 ml-1">— drag to see projected losses</span>
      </div>

      {/* Slider */}
      <div className="mb-6">
        <div className="flex items-baseline justify-between mb-3">
          <span className="text-xs text-zinc-400">
            Fix in{' '}
            <span className={`text-xl font-bold tabular-nums ${urgencyColor}`}>{delay}</span>
            <span className="text-sm ml-1">day{delay !== 1 ? 's' : ''}</span>
          </span>
          <span className={`text-xs font-semibold ${urgencyColor}`}>{urgencyLabel}</span>
        </div>

        <input
          type="range"
          min={0}
          max={30}
          value={delay}
          onChange={e => setDelay(Number(e.target.value))}
          className="w-full h-2 rounded-full appearance-none cursor-pointer"
          style={{ background: sliderFill }}
        />

        <div className="flex justify-between mt-1.5 px-0.5">
          {MARKS.map(d => (
            <button
              key={d}
              onClick={() => setDelay(d)}
              className={`text-xs transition-colors ${delay === d ? 'text-zinc-200 font-medium' : 'text-zinc-600 hover:text-zinc-400'}`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Impact cards */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="rounded-lg bg-zinc-800/70 border border-zinc-700/50 p-3 text-center">
          <div className="flex items-center justify-center gap-1 mb-1.5">
            <TrendingDown className="w-3 h-3 text-red-400" />
            <p className="text-xs text-zinc-500">ARR at Risk</p>
          </div>
          <p className="text-lg font-bold text-red-300 tabular-nums leading-none">{formatArr(Math.round(arrLoss))}</p>
          <p className="text-xs text-zinc-600 mt-1">of {formatArr(bug.fixRoi.expectedArrLossIfUnfixed)}</p>
        </div>
        <div className="rounded-lg bg-zinc-800/70 border border-zinc-700/50 p-3 text-center">
          <div className="flex items-center justify-center gap-1 mb-1.5">
            <DollarSign className="w-3 h-3 text-orange-400" />
            <p className="text-xs text-zinc-500">MRR Bleeding</p>
          </div>
          <p className="text-lg font-bold text-orange-300 tabular-nums leading-none">{formatMrr(Math.round(mrrBleeding))}</p>
          <p className="text-xs text-zinc-600 mt-1">over {delay}d delay</p>
        </div>
        <div className="rounded-lg bg-zinc-800/70 border border-zinc-700/50 p-3 text-center">
          <div className="flex items-center justify-center gap-1 mb-1.5">
            <span className="text-green-400 text-xs">✓</span>
            <p className="text-xs text-zinc-500">Save by Fixing Now</p>
          </div>
          <p className="text-lg font-bold text-green-300 tabular-nums leading-none">{formatArr(Math.round(Math.max(0, saveByActingNow)))}</p>
          <p className="text-xs text-zinc-600 mt-1">vs waiting {delay}d</p>
        </div>
      </div>

      {/* Accumulation bar */}
      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-zinc-500">Loss accumulated</span>
          <span className={`font-semibold tabular-nums ${urgencyColor}`}>{Math.round(pct)}%</span>
        </div>
        <div className="h-3 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{ width: `${pct}%`, background: barGradient }}
          />
        </div>
        <p className="text-xs text-zinc-600 mt-2 text-center">
          ~{formatMrr(Math.round(dailyBleedRate(bug.totalMrrAtRisk)))}/day in revenue risk · {bug.fixRoi.effortEstimate} fix effort
        </p>
      </div>
    </div>
  );
}
