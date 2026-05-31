import { NextResponse } from 'next/server';
import { fetchRevenueBugs } from '@/lib/coral';
import { buildDigestBlocks, sendSlackMessage } from '@/lib/slack';

export async function POST() {
  try {
    const { bugs, metrics } = await fetchRevenueBugs();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    const blocks = buildDigestBlocks(bugs, metrics, appUrl);
    const result = await sendSlackMessage(blocks);

    return NextResponse.json({ ok: result.ok, bugCount: bugs.length, totalMrrAtRisk: metrics.totalMrrAtRisk });
  } catch (err) {
    console.error('POST /api/digest failed:', err);
    return NextResponse.json({ error: 'Failed to send digest' }, { status: 500 });
  }
}
