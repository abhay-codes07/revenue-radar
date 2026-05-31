import type { RevenueImpactBug, DashboardMetrics } from '@/types';

function riskEmoji(level: string): string {
  const map: Record<string, string> = { critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' };
  return map[level] ?? '⚪';
}

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

type SlackBlock = Record<string, unknown>;

export function buildDigestBlocks(
  bugs: RevenueImpactBug[],
  metrics: DashboardMetrics,
  appUrl: string
): SlackBlock[] {
  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const top = bugs.slice(0, 3);

  const bugBlocks: SlackBlock[] = top.map(bug => ({
    type: 'section',
    text: {
      type: 'mrkdwn',
      text: [
        `${riskEmoji(bug.riskLevel)} *[${bug.riskLevel.toUpperCase()}]* <${appUrl}/incident/${bug.id}|${bug.errorTitle}>`,
        `$${bug.totalMrrAtRisk.toLocaleString()} MRR · ${bug.affectedPayingCustomers.length} customer${bug.affectedPayingCustomers.length !== 1 ? 's' : ''} · ${daysSince(bug.firstSeen)}d old`,
      ].join('\n'),
    },
  }));

  return [
    {
      type: 'header',
      text: { type: 'plain_text', text: `🚨 RevenueRadar — ${dateStr}`, emoji: true },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Total MRR at Risk*\n$${metrics.totalMrrAtRisk.toLocaleString()}` },
        { type: 'mrkdwn', text: `*Active Bugs*\n${metrics.activeBugCount}` },
        { type: 'mrkdwn', text: `*Critical*\n${metrics.criticalBugCount}` },
        { type: 'mrkdwn', text: `*Churn Risk Alerts*\n${metrics.churnRiskAlertCount}` },
      ],
    },
    { type: 'divider' },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: '*Top bugs by revenue impact:*' },
    },
    ...bugBlocks,
    { type: 'divider' },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: 'Open RevenueRadar Dashboard', emoji: true },
          url: appUrl,
          style: 'primary',
        },
      ],
    },
  ];
}

export function buildTriageBlocks(
  bug: RevenueImpactBug,
  appUrl: string
): SlackBlock[] {
  const customers = bug.affectedPayingCustomers
    .slice(0, 3)
    .map(c => `• ${c.name} — $${c.mrr.toLocaleString()}/mo`)
    .join('\n');

  return [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${riskEmoji(bug.riskLevel)} New ${bug.riskLevel.toUpperCase()} Incident Detected`, emoji: true },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*${bug.errorTitle}*\n\`${bug.filePath}\``,
      },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*MRR at Risk*\n$${bug.totalMrrAtRisk.toLocaleString()}` },
        { type: 'mrkdwn', text: `*Paying Customers Affected*\n${bug.affectedPayingCustomers.length}` },
      ],
    },
    ...(customers ? [{
      type: 'section',
      text: { type: 'mrkdwn', text: `*Affected accounts:*\n${customers}` },
    }] : []),
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: 'View Full Impact', emoji: true },
          url: `${appUrl}/incident/${bug.id}`,
          style: 'danger',
        },
      ],
    },
  ];
}

export async function sendSlackMessage(blocks: SlackBlock[]): Promise<{ ok: boolean; ts?: string }> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn('SLACK_WEBHOOK_URL not set — skipping Slack message');
    return { ok: false };
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ blocks }),
  });

  if (!response.ok) {
    console.error('Slack webhook failed:', await response.text());
    return { ok: false };
  }

  return { ok: true };
}
