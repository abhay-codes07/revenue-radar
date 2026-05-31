import { NextResponse } from 'next/server';
import { fetchChurnRisks } from '@/lib/coral';

export const revalidate = 60;

export async function GET() {
  try {
    const accounts = await fetchChurnRisks();
    return NextResponse.json({ accounts });
  } catch (err) {
    console.error('GET /api/churn-risks failed:', err);
    return NextResponse.json({ error: 'Failed to fetch churn risks' }, { status: 500 });
  }
}
