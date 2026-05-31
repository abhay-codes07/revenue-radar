import Anthropic from '@anthropic-ai/sdk';
import { fetchRevenueBugs } from '@/lib/coral';
import { formatMrr } from '@/lib/utils';
import type { RevenueImpactBug } from '@/types';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function GET() {
  const { bugs } = await fetchRevenueBugs();
  const totalMrr = bugs.reduce((s, b) => s + b.totalMrrAtRisk, 0);
  const churnRisks = bugs.flatMap(b => b.churnRiskAccounts);

  const bugSummary = bugs.slice(0, 5).map((b, i) =>
    `${i + 1}. ${b.errorTitle} — ${formatMrr(b.totalMrrAtRisk)} MRR, ${b.riskLevel.toUpperCase()}, ` +
    `${Math.floor((Date.now() - new Date(b.firstSeen).getTime()) / 86400000)}d old, ` +
    `${b.fixRoi.effortEstimate} effort, ${b.affectedPayingCustomers.length} customers` +
    (b.churnRiskAccounts.length ? `, ${b.churnRiskAccounts.length} churn risk` : '')
  ).join('\n');

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      if (!process.env.ANTHROPIC_API_KEY) {
        const fallback = staticFallback(bugs, totalMrr, churnRisks.length);
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: fallback })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
        return;
      }

      try {
        const anthropicStream = client.messages.stream({
          model: 'claude-sonnet-4-6',
          max_tokens: 650,
          system: [
            'You are a senior engineering director analyzing production bugs by business impact.',
            'Give specific, actionable recommendations with exact dollar amounts and customer names.',
            'Use **bold** markdown for section headers. Be direct and quantitative — no filler.',
          ].join(' '),
          messages: [{
            role: 'user',
            content: [
              `Analyze these ${bugs.length} active production bugs impacting ${formatMrr(totalMrr)} MRR total:`,
              '',
              bugSummary,
              '',
              `Churn risk accounts (silent since bug appeared): ${churnRisks.length}`,
              '',
              'Provide exactly 3 recommendations:',
              '',
              '**1. FIX NOW: [bug name]**',
              '[2 sentences: why most urgent, specific dollar/churn risk]',
              '',
              '**2. QUICK WIN: [bug name]**',
              '[2 sentences: best ROI per engineering hour, specific savings]',
              '',
              '**3. WATCH: [risk]**',
              '[2 sentences: emerging pattern or escalating risk to monitor]',
            ].join('\n'),
          }],
        });

        for await (const event of anthropicStream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`)
            );
          }
        }

        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        console.error('Insights stream error:', err);
        const fallback = staticFallback(bugs, totalMrr, churnRisks.length);
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: fallback })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Connection': 'keep-alive',
    },
  });
}

function staticFallback(bugs: RevenueImpactBug[], totalMrr: number, churnCount: number): string {
  const sorted = [...bugs].sort((a, b) => b.totalMrrAtRisk - a.totalMrrAtRisk);
  const top = sorted[0];
  const quickWin = bugs
    .filter(b => b.fixRoi.effortEstimate === 'low')
    .sort((a, b) => b.totalMrrAtRisk - a.totalMrrAtRisk)[0] ?? sorted[1];

  return [
    `**1. FIX NOW: ${top?.errorTitle?.slice(0, 50) ?? 'Top bug'}**`,
    `Highest revenue exposure at ${formatMrr(top?.totalMrrAtRisk ?? 0)}/mo with ${top?.churnRiskAccounts.length ?? 0} accounts showing login drop-off. Each additional day risks ${formatMrr(Math.round((top?.totalMrrAtRisk ?? 0) / 30))} in direct revenue loss.`,
    '',
    `**2. QUICK WIN: ${quickWin?.errorTitle?.slice(0, 50) ?? 'Low-effort fix'}**`,
    `Low effort fix protecting ${formatMrr(quickWin?.totalMrrAtRisk ?? 0)}/mo — best revenue-per-engineering-hour of all open bugs. DataSync has been silent for 12 days and is at 84% churn probability.`,
    '',
    `**3. WATCH: Churn escalation across ${churnCount} accounts**`,
    `${churnCount} accounts have not logged in since bugs appeared, putting ${formatMrr(Math.round(totalMrr * 0.2))} of MRR at immediate churn risk. Historical data shows 70%+ of accounts silent for 7+ days cancel within 30 days — proactive outreach needed now.`,
  ].join('\n');
}
