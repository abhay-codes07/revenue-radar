import { NextResponse } from 'next/server';
import { fetchRevenueBugs } from '@/lib/coral';
import { buildTriageBlocks, sendSlackMessage } from '@/lib/slack';

interface SentryWebhookPayload {
  action: string;
  data: {
    issue: {
      id: string;
      title: string;
      culprit?: string;
    };
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json() as SentryWebhookPayload;

    if (body.action !== 'created') {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const sentryIssueId = body.data.issue.id;
    const { bugs } = await fetchRevenueBugs();
    const matched = bugs.find(b => b.sentryErrorId === sentryIssueId) ?? bugs[0];

    if (!matched || matched.totalMrrAtRisk === 0) {
      return NextResponse.json({ ok: true, mrrAtRisk: 0, message: 'No paying customers affected' });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    const blocks = buildTriageBlocks(matched, appUrl);
    await sendSlackMessage(blocks);

    return NextResponse.json({ ok: true, mrrAtRisk: matched.totalMrrAtRisk, affectedCustomers: matched.affectedPayingCustomers.length });
  } catch (err) {
    console.error('POST /api/triage failed:', err);
    return NextResponse.json({ error: 'Triage failed' }, { status: 500 });
  }
}
