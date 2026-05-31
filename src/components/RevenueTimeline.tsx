'use client';

import type { TimelineDataPoint } from '@/types';
import { formatMrr } from '@/lib/utils';

interface RevenueTimelineProps {
  data: TimelineDataPoint[];
}

const SVG_W = 800;
const SVG_H = 220;
const PAD_L = 72;
const PAD_B = 44;
const PAD_T = 24;
const PAD_R = 24;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_B - PAD_T;

function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const cp1x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * 0.4;
    const cp1y = pts[i - 1].y;
    const cp2x = pts[i].x - (pts[i].x - pts[i - 1].x) * 0.4;
    const cp2y = pts[i].y;
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${pts[i].x},${pts[i].y}`;
  }
  return d;
}

export function RevenueTimeline({ data }: RevenueTimelineProps) {
  if (!data || data.length < 2) {
    return (
      <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5 h-48 flex items-center justify-center">
        <p className="text-zinc-600 text-sm">No timeline data available</p>
      </div>
    );
  }

  const maxMrr = Math.max(...data.map(d => d.mrrAtRisk), 1);

  const pts = data.map((d, i) => ({
    x: PAD_L + (i / (data.length - 1)) * PLOT_W,
    y: PAD_T + PLOT_H - (d.mrrAtRisk / maxMrr) * PLOT_H,
    ...d,
  }));

  const linePath = smoothPath(pts);
  const areaPath =
    linePath +
    ` L ${pts[pts.length - 1].x},${PAD_T + PLOT_H} L ${pts[0].x},${PAD_T + PLOT_H} Z`;

  const yTicks = [0, maxMrr * 0.25, maxMrr * 0.5, maxMrr * 0.75, maxMrr];
  const xTickIndices = [0, Math.floor(data.length / 4), Math.floor(data.length / 2), Math.floor((3 * data.length) / 4), data.length - 1];

  const bugEvents = pts.filter(p => p.newBugsAdded > 0);

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5">
      <div className="flex items-start justify-between mb-4 gap-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-200">Revenue at Risk — 30-Day Trend</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Cumulative MRR exposed as bugs appeared — orange markers show new bug introductions
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-zinc-600 mb-0.5">Currently exposed</p>
          <p className="text-base font-bold text-red-300">
            {formatMrr(data[data.length - 1]?.mrrAtRisk ?? 0)}
          </p>
          <p className="text-xs text-zinc-500">MRR / month</p>
        </div>
      </div>

      <div className="overflow-x-auto -mx-1">
        <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full" style={{ minWidth: 380 }}>
          <defs>
            <linearGradient id="mrrAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity={0.28} />
              <stop offset="85%" stopColor="#ef4444" stopOpacity={0.03} />
            </linearGradient>
          </defs>

          {/* Horizontal grid + Y labels */}
          {yTicks.map((v, i) => {
            const y = PAD_T + PLOT_H - (v / maxMrr) * PLOT_H;
            return (
              <g key={i}>
                <line
                  x1={PAD_L} y1={y} x2={SVG_W - PAD_R} y2={y}
                  stroke="#27272a" strokeWidth={i === 0 ? 1 : 0.5}
                />
                <text x={PAD_L - 6} y={y + 3.5} fill="#52525b" fontSize={8.5} textAnchor="end">
                  {formatMrr(v)}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          <path d={areaPath} fill="url(#mrrAreaGrad)" />

          {/* Line */}
          <path d={linePath} fill="none" stroke="#ef4444" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

          {/* Bug introduction event markers */}
          {bugEvents.map((e, i) => (
            <g key={i}>
              <line
                x1={e.x} y1={PAD_T} x2={e.x} y2={PAD_T + PLOT_H}
                stroke="#f97316" strokeWidth={1} strokeDasharray="3,3" opacity={0.45}
              />
              <circle cx={e.x} cy={e.y} r={4.5} fill="#f97316" stroke="#18181b" strokeWidth={1.5} />
              <text x={e.x + 5} y={PAD_T + 12} fill="#f97316" fontSize={7.5} opacity={0.85}>
                +bug
              </text>
            </g>
          ))}

          {/* Data dots (sparse) */}
          {pts
            .filter((_, i) => i % 3 === 0)
            .map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y} r={2} fill="#ef4444" opacity={0.5} />
            ))}

          {/* Today marker */}
          <g>
            <line
              x1={pts[pts.length - 1].x}
              y1={PAD_T}
              x2={pts[pts.length - 1].x}
              y2={PAD_T + PLOT_H}
              stroke="#52525b"
              strokeWidth={1}
              strokeDasharray="4,3"
            />
            <text
              x={pts[pts.length - 1].x - 4}
              y={PAD_T + 11}
              fill="#71717a"
              fontSize={7.5}
              textAnchor="end"
            >
              Today
            </text>
          </g>

          {/* Axes */}
          <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={PAD_T + PLOT_H} stroke="#3f3f46" strokeWidth={1} />
          <line x1={PAD_L} y1={PAD_T + PLOT_H} x2={SVG_W - PAD_R} y2={PAD_T + PLOT_H} stroke="#3f3f46" strokeWidth={1} />

          {/* X-axis date labels */}
          {xTickIndices.map(i => {
            const pt = pts[i];
            if (!pt) return null;
            const d = new Date(pt.date);
            const label = `${d.toLocaleString('default', { month: 'short' })} ${d.getDate()}`;
            return (
              <text key={i} x={pt.x} y={SVG_H - 8} fill="#52525b" fontSize={8} textAnchor="middle">
                {label}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Summary row */}
      <div className="mt-3 pt-3 border-t border-zinc-800 flex items-center gap-6 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-red-500 inline-block rounded" />
          MRR at risk
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />
          New bug introduced
        </span>
        <span className="ml-auto">
          {data[0] && (
            <>
              +{formatMrr((data[data.length - 1]?.mrrAtRisk ?? 0) - (data[0]?.mrrAtRisk ?? 0))} in 30 days
            </>
          )}
        </span>
      </div>
    </div>
  );
}
