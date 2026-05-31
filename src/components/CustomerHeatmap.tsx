'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Grid3x3 } from 'lucide-react';
import type { RevenueImpactBug } from '@/types';
import { formatMrr } from '@/lib/utils';

interface CustomerHeatmapProps {
  bugs: RevenueImpactBug[];
}

function buildCustomers(bugs: RevenueImpactBug[]) {
  const map = new Map<string, { id: string; name: string; email: string; mrr: number }>();
  for (const bug of bugs) {
    for (const c of bug.affectedPayingCustomers) {
      if (!map.has(c.customerId)) {
        map.set(c.customerId, { id: c.customerId, name: c.name, email: c.email, mrr: c.mrr });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.mrr - a.mrr);
}

type CellState = 'churn-risk' | 'affected' | 'none';

function getCellState(customerId: string, bug: RevenueImpactBug): CellState {
  if (bug.churnRiskAccounts.some(cr => cr.customerId === customerId)) return 'churn-risk';
  if (bug.affectedPayingCustomers.some(c => c.customerId === customerId)) return 'affected';
  return 'none';
}

export function CustomerHeatmap({ bugs }: CustomerHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<{ customerId: string; bugId: string } | null>(null);
  const customers = useMemo(() => buildCustomers(bugs), [bugs]);

  const compoundMap = useMemo(() => {
    return new Map(
      customers.map(c => {
        const hitBugs = bugs.filter(b => b.affectedPayingCustomers.some(pc => pc.customerId === c.id));
        const churnProbs = bugs.flatMap(b =>
          b.churnRiskAccounts.filter(cr => cr.customerId === c.id).map(cr => cr.churnProbability)
        );
        const compoundProb = churnProbs.length
          ? 1 - churnProbs.reduce((acc, p) => acc * (1 - p), 1)
          : 0;
        return [c.id, { bugCount: hitBugs.length, compoundProb }];
      })
    );
  }, [customers, bugs]);

  if (!customers.length || !bugs.length) return null;

  const multiExposed = customers.filter(c => (compoundMap.get(c.id)?.bugCount ?? 0) > 1);

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-900 p-5">
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-2">
          <Grid3x3 className="w-4 h-4 text-zinc-400" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-200">Customer Exposure Heatmap</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {customers.length} customers × {bugs.length} bugs · cells sized by churn risk intensity
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs shrink-0">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-red-500/60 inline-block border border-red-500/40" />
            <span className="text-zinc-500">Churn risk</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-orange-500/35 inline-block border border-orange-500/30" />
            <span className="text-zinc-500">Affected</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-zinc-800 inline-block border border-zinc-700" />
            <span className="text-zinc-500">Clean</span>
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="text-left text-zinc-500 font-medium pb-3 pr-4 w-40">Customer</th>
              {bugs.map(bug => (
                <th key={bug.id} className="pb-3 px-1">
                  <Link href={`/incident/${bug.id}`} className="group block">
                    <div
                      className="text-zinc-500 font-mono text-center group-hover:text-zinc-300 transition-colors mx-auto truncate"
                      style={{ maxWidth: 72, writingMode: 'vertical-lr', transform: 'rotate(180deg)', height: 64, lineHeight: '72px' }}
                      title={bug.errorTitle}
                    >
                      {bug.sentryErrorId}
                    </div>
                  </Link>
                </th>
              ))}
              <th className="text-right text-zinc-500 font-medium pb-3 pl-4">MRR</th>
              <th className="text-right text-zinc-500 font-medium pb-3 pl-3">Bugs</th>
            </tr>
          </thead>
          <tbody>
            {customers.map(customer => {
              const compound = compoundMap.get(customer.id)!;
              const isMulti = compound.bugCount > 1;
              return (
                <tr key={customer.id} className="group/row">
                  <td className="pr-4 py-1.5">
                    <div className="flex items-center gap-2">
                      {isMulti && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0 animate-pulse"
                          title={`Exposed to ${compound.bugCount} bugs`}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-zinc-300 font-medium truncate max-w-[130px]">{customer.name}</p>
                        {isMulti && (
                          <p className="text-orange-400/70 text-xs">
                            {Math.round(compound.compoundProb * 100)}% compound risk
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  {bugs.map(bug => {
                    const state = getCellState(customer.id, bug);
                    const churnProb = bug.churnRiskAccounts.find(cr => cr.customerId === customer.id)?.churnProbability ?? 0;
                    const isHovered = hoveredCell?.customerId === customer.id && hoveredCell?.bugId === bug.id;

                    let bg = 'rgba(39,39,42,0.8)';
                    let border = '1px solid rgba(63,63,70,0.5)';
                    let textColor = '#52525b';
                    let cellText = '·';

                    if (state === 'churn-risk') {
                      const intensity = 0.3 + churnProb * 0.55;
                      bg = `rgba(239,68,68,${intensity})`;
                      border = `1px solid rgba(239,68,68,0.5)`;
                      textColor = '#fca5a5';
                      cellText = `${Math.round(churnProb * 100)}%`;
                    } else if (state === 'affected') {
                      bg = 'rgba(249,115,22,0.22)';
                      border = '1px solid rgba(249,115,22,0.35)';
                      textColor = '#fdba74';
                      cellText = '●';
                    }

                    return (
                      <td key={bug.id} className="px-1 py-1.5 text-center">
                        <Link href={`/incident/${bug.id}`}>
                          <div
                            className="w-11 h-8 rounded mx-auto flex items-center justify-center text-xs font-bold cursor-pointer transition-all"
                            style={{
                              background: bg,
                              border,
                              color: textColor,
                              transform: isHovered ? 'scale(1.15)' : 'scale(1)',
                              boxShadow: isHovered && state === 'churn-risk'
                                ? '0 0 8px rgba(239,68,68,0.4)'
                                : 'none',
                            }}
                            title={
                              state === 'churn-risk'
                                ? `${customer.name} — ${bug.sentryErrorId} — churn risk ${Math.round(churnProb * 100)}%`
                                : state === 'affected'
                                ? `${customer.name} — ${bug.sentryErrorId} — affected`
                                : `${customer.name} — ${bug.sentryErrorId} — not affected`
                            }
                            onMouseEnter={() => setHoveredCell({ customerId: customer.id, bugId: bug.id })}
                            onMouseLeave={() => setHoveredCell(null)}
                          >
                            {cellText}
                          </div>
                        </Link>
                      </td>
                    );
                  })}
                  <td className="pl-4 py-1.5 text-right">
                    <span className="text-zinc-300 font-semibold tabular-nums">{formatMrr(customer.mrr)}</span>
                  </td>
                  <td className="pl-3 py-1.5 text-right">
                    <span className={`font-bold tabular-nums ${isMulti ? 'text-orange-400' : 'text-zinc-600'}`}>
                      {compound.bugCount}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {multiExposed.length > 0 && (
        <div className="mt-5 pt-4 border-t border-zinc-800">
          <p className="text-xs text-zinc-500 mb-2">
            <span className="text-orange-400 font-semibold">{multiExposed.length} customer{multiExposed.length !== 1 ? 's' : ''}</span>
            {' '}hit by multiple bugs — compounded churn probability is elevated
          </p>
          <div className="flex flex-wrap gap-2">
            {multiExposed.map(c => {
              const compound = compoundMap.get(c.id)!;
              return (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                  <span className="text-zinc-300 font-medium">{c.name}</span>
                  <span className="text-orange-400">{compound.bugCount} bugs · {formatMrr(c.mrr)}</span>
                  <span className="text-red-400 font-bold">{Math.round(compound.compoundProb * 100)}% risk</span>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
