import { NextResponse } from 'next/server';
import { fetchBugById } from '@/lib/coral';
import { generateFixPlaybook } from '@/lib/claude';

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
    const playbook = await generateFixPlaybook(bug);
    return NextResponse.json({ playbook });
  } catch (err) {
    console.error(`GET /api/playbook/${id} failed:`, err);
    return NextResponse.json({ error: 'Failed to generate playbook' }, { status: 500 });
  }
}
