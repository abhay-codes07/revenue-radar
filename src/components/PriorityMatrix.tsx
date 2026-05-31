'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { RevenueImpactBug } from '@/types';
import { formatMrr, calcPriorityScore } from '@/lib/utils';

interface PriorityMatrixProps {
  bugs: RevenueImpactBug[];
}

const EFFORT_X: Record<string, number> = { low: 130, medium: 310, high: 490 };
const MRR_MAX = 150000;
const MRR_THRESHOLD = 40000; // divides "high" vs "low" value quadrants

const SVG_W = 620;
const SVG_H = 360;
const PAD_L = 68;
const PAD_B = 52;
const PAD_T = 28;
const PAD_R = 18;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_B - PAD_T;

function mrrToY(mrr: number): number {
  return PAD_T + PLOT_H - Math.min(mrr / MRR_MAX, 1) * PLOT_H;
}

const DIV_Y = mrrToY(MRR_THRESHOLD);
const DIV_X = PAD_L + (EFFORT_X.medium + EFFORT_X.high) / 2;

const RISK_STYLE: Record<string, { fill: string; stroke: string; glow: string }> = {
  critical: { fill: '#ef4444', stroke: '#dc2626', glow: '#ef444440' },
  high:     { fill: '#f97316', stroke: '#ea580c', glow: '#f9731640' },
  medium:   { fill: '#eab308', stroke: '#ca8a04', glow: '#eab30840' },
  low:      { fill: '#71717a', stroke: '#52525b', glow: '#71717a40' },
};

export function PriorityMatrix({ bugs }: PriorityMatrixProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const yLabels = [0, 50000, 100000, 150000];

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5">
      <div className="flex items-start justify-between mb-4 gap-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-200">Priority Matrix</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Plot of fix effort vs. revenue impact — bubble size = customers affected
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs shrink-0">
          {(['critical', 'high', 'medium'] as const).map(r => (
            <span key={r} className="flex items-center gap-1.5 text-zinc-500">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ background: RISK_STYLE[r].fill }}
              />
              {r}
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto -mx-1">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full"
          style={{ minWidth: 400 }}
        >
          {/* Quadrant background fills */}
          <rect x={PAD_L} y={PAD_T} width={DIV_X - PAD_L} height={DIV_Y - PAD_T} fill="#22c55e07" />
          <rect x={DIV_X} y={PAD_T} width={SVG_W - PAD_R - DIV_X} height={DIV_Y - PAD_T} fill="#3b82f607" />
          <rect x={PAD_L} y={DIV_Y} width={DIV_X - PAD_L} height={SVG_H - PAD_B - DIV_Y} fill="#eab30807" />
          <rect x={DIV_X} y={DIV_Y} width={SVG_W - PAD_R - DIV_X} height={SVG_H - PAD_B - DIV_Y} fill="#52525b05" />

          {/* Quadrant labels */}
          <text x={PAD_L + 10} y={PAD_T + 18} fill="#22c55e" fontSize={10} fontWeight="700" opacity={0.9}>
            ⚡ ACT NOW
          </text>
          <text x={DIV_X + 10} y={PAD_T + 18} fill="#60a5fa" fontSize={10} fontWeight="700" opacity={0.9}>
            📋 PLAN SPRINT
          </text>
          <text x={PAD_L + 10} y={SVG_H - PAD_B - 10} fill="#ca8a04" fontSize={10} fontWeight="700" opacity={0.8}>
            ✓ BATCH LATER
          </text>
          <text x={DIV_X + 10} y={SVG_H - PAD_B - 10} fill="#71717a" fontSize={10} fontWeight="700" opacity={0.7}>
            ⏸ DEFER
          </text>

          {/* Divider lines */}
          <line
            x1={PAD_L} y1={DIV_Y} x2={SVG_W - PAD_R} y2={DIV_Y}
            stroke="#3f3f46" strokeWidth={1} strokeDasharray="5,3"
          />
          <line
            x1={DIV_X} y1={PAD_T} x2={DIV_X} y2={SVG_H - PAD_B}
            stroke="#3f3f46" strokeWidth={1} strokeDasharray="5,3"
          />

          {/* Y axis */}
          <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={SVG_H - PAD_B} stroke="#27272a" strokeWidth={1} />
          {yLabels.map(v => {
            const y = mrrToY(v);
            return (
              <g key={v}>
                <line x1={PAD_L - 4} y1={y} x2={PAD_L} y2={y} stroke="#3f3f46" strokeWidth={1} />
                <text x={PAD_L - 7} y={y + 3.5} fill="#52525b" fontSize={8.5} textAnchor="end">
                  {v === 0 ? '$0' : `$${v / 1000}K`}
                </text>
              </g>
            );
          })}
          <text
            x={14}
            y={PAD_T + PLOT_H / 2}
            fill="#52525b"
            fontSize={8.5}
            textAnchor="middle"
            transform={`rotate(-90, 14, ${PAD_T + PLOT_H / 2})`}
          >
            MRR at Risk
          </text>

          {/* X axis */}
          <line x1={PAD_L} y1={SVG_H - PAD_B} x2={SVG_W - PAD_R} y2={SVG_H - PAD_B} stroke="#27272a" strokeWidth={1} />
          {(['low', 'medium', 'high'] as const).map(effort => {
            const x = PAD_L + EFFORT_X[effort];
            const label = effort === 'low' ? 'Easy Fix' : effort === 'medium' ? 'Medium Effort' : 'Hard Fix';
            return (
              <g key={effort}>
                <line x1={x} y1={SVG_H - PAD_B} x2={x} y2={SVG_H - PAD_B + 5} stroke="#3f3f46" strokeWidth={1} />
                <text x={x} y={SVG_H - PAD_B + 17} fill="#52525b" fontSize={8.5} textAnchor="middle">
                  {label}
                </text>
              </g>
            );
          })}
          <text
            x={PAD_L + PLOT_W / 2}
            y={SVG_H - 5}
            fill="#52525b"
            fontSize={8.5}
            textAnchor="middle"
          >
            Fix Effort →
          </text>

          {/* Bubbles */}
          {bugs.map(bug => {
            const cx = PAD_L + EFFORT_X[bug.fixRoi.effortEstimate];
            const cy = mrrToY(bug.totalMrrAtRisk);
            const r = Math.max(14, Math.min(30, Math.sqrt(bug.affectedPayingCustomers.length) * 8));
            const s = RISK_STYLE[bug.riskLevel];
            const score = calcPriorityScore(bug);
            const isHovered = hoveredId === bug.id;

            // Tooltip position: clamp to stay inside SVG
            const tipX = Math.min(cx + r + 8, SVG_W - 185);
            const tipY = Math.max(cy - 50, PAD_T + 2);

            return (
              <g key={bug.id}>
                {/* Outer glow ring for critical */}
                {bug.riskLevel === 'critical' && (
                  <circle cx={cx} cy={cy} r={r + 8} fill="none" stroke={s.glow} strokeWidth={2} />
                )}

                {/* Hover ring */}
                {isHovered && (
                  <circle cx={cx} cy={cy} r={r + 5} fill="none" stroke={s.fill} strokeWidth={1.5} opacity={0.4} />
                )}

                <Link href={`/incident/${bug.id}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? r + 2 : r}
                    fill={s.fill}
                    fillOpacity={0.8}
                    stroke={s.stroke}
                    strokeWidth={isHovered ? 2 : 1.5}
                    style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                    onMouseEnter={() => setHoveredId(bug.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                </Link>

                {/* Priority score text inside bubble */}
                <text
                  x={cx}
                  y={cy + 4}
                  fill="white"
                  fontSize={10}
                  fontWeight="800"
                  textAnchor="middle"
                  style={{ pointerEvents: 'none' }}
                >
                  {score}
                </text>

                {/* Tooltip */}
                {isHovered && (
                  <g style={{ pointerEvents: 'none' }}>
                    <rect
                      x={tipX}
                      y={tipY}
                      width={176}
                      height={84}
                      rx={6}
                      fill="#18181b"
                      stroke="#3f3f46"
                      strokeWidth={1}
                    />
                    <text x={tipX + 10} y={tipY + 17} fill="#f4f4f5" fontSize={9.5} fontWeight="600">
                      {bug.errorTitle.length > 30 ? bug.errorTitle.slice(0, 30) + '…' : bug.errorTitle}
                    </text>
                    <text x={tipX + 10} y={tipY + 33} fill="#ef4444" fontSize={9}>
                      {formatMrr(bug.totalMrrAtRisk)} MRR at risk
                    </text>
                    <text x={tipX + 10} y={tipY + 48} fill="#a1a1aa" fontSize={9}>
                      {bug.affectedPayingCustomers.length} paying customers
                    </text>
                    <text x={tipX + 10} y={tipY + 63} fill="#a1a1aa" fontSize={9}>
                      P-Score: {score} · {bug.fixRoi.effortEstimate} effort
                    </text>
                    <text x={tipX + 10} y={tipY + 77} fill="#60a5fa" fontSize={8.5}>
                      Click to view incident →
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bug legend */}
      <div className="mt-3 pt-3 border-t border-zinc-800 space-y-1">
        {[...bugs]
          .sort((a, b) => calcPriorityScore(b) - calcPriorityScore(a))
          .map(bug => {
            const score = calcPriorityScore(bug);
            const s = RISK_STYLE[bug.riskLevel];
            return (
              <Link key={bug.id} href={`/incident/${bug.id}`}>
                <div className="flex items-center gap-3 py-1.5 px-2 hover:bg-zinc-800/60 rounded-lg cursor-pointer transition-colors">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: s.fill }}
                  />
                  <span className="text-xs text-zinc-300 flex-1 truncate">{bug.errorTitle}</span>
                  <span className="text-xs text-red-400 font-medium">{formatMrr(bug.totalMrrAtRisk)}</span>
                  <span className="text-xs font-bold text-zinc-500 w-16 text-right">
                    P-Score: {score}
                  </span>
                </div>
              </Link>
            );
          })}
      </div>
    </div>
  );
}
