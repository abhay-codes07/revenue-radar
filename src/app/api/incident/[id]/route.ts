import { NextResponse } from 'next/server';
import { fetchBugById } from '@/lib/coral';
import { generateBugAnalysis } from '@/lib/claude';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const bug = await fetchBugById(id);
    if (!bug) {
      return NextResponse.json({ error: 'Bug not found' }, { status: 404 });
    }

    const aiSummary = await generateBugAnalysis(bug);
    return NextResponse.json({ bug, aiSummary });
  } catch (err) {
    console.error(`GET /api/incident/${id} failed:`, err);
    return NextResponse.json({ error: 'Failed to fetch incident' }, { status: 500 });
  }
}
