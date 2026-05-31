import { NextResponse } from 'next/server';
import { fetchRevenueBugs } from '@/lib/coral';
import { REVENUE_TIMELINE } from '@/lib/mock-data';

export async function GET() {
  try {
    const { bugs, metrics } = await fetchRevenueBugs();
    return NextResponse.json({
      bugs,
      metrics,
      timeline: REVENUE_TIMELINE,
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    console.error('GET /api/bugs failed:', err);
    return NextResponse.json({ error: 'Failed to fetch bugs' }, { status: 500 });
  }
}
