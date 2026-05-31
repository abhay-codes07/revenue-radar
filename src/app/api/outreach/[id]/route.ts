import { NextResponse } from 'next/server';
import { MOCK_BUGS } from '@/lib/mock-data';
import type { OutreachDraft } from '@/types';

function emailFallback(bugTitle: string, name: string, daysSilent: number): OutreachDraft {
  return {
    channel: 'email',
    subject: `We noticed something — wanted to reach out`,
    body: `Hi ${name} team,

I wanted to personally reach out because we noticed reduced activity on your account over the past ${daysSilent} days — which coincides with an issue we recently identified.

We found a bug (${bugTitle}) that may have impacted your experience. Our team is working urgently to resolve it, and I wanted to make sure you heard from us directly rather than discovering it on your own.

Here's what we're doing:
• Root cause identified, fix in progress
• No data loss occurred
• We'll notify you as soon as it's resolved

I'd love 15 minutes on a call this week to walk you through what happened and what we're doing to prevent it. Would that work?

Sincerely,
Customer Success`,
  };
}

function slackFallback(bugTitle: string, name: string, daysSilent: number): OutreachDraft {
  return {
    channel: 'slack',
    subject: '',
    body: `Hey ${name} team 👋

Quick heads up — we noticed you've been quiet for about ${daysSilent} days and wanted to check in proactively.

We recently identified an issue (*${bugTitle}*) that may have affected your experience. We're actively working on a fix and wanted you to hear from us directly.

Would you have 10 mins for a quick call this week? Or if async is easier, happy to send over a written summary of what happened and what we're doing about it. Just let us know 🙏`,
  };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const url = new URL(request.url);
  const customerId = url.searchParams.get('customerId');
  const channel = (url.searchParams.get('channel') ?? 'email') as 'email' | 'slack';

  const bug = MOCK_BUGS.find(b => b.id === id);
  if (!bug) return NextResponse.json({ error: 'Bug not found' }, { status: 404 });

  const account =
    bug.churnRiskAccounts.find(a => a.customerId === customerId) ??
    bug.churnRiskAccounts[0];
  if (!account) return NextResponse.json({ error: 'Account not found' }, { status: 404 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    try {
      const Anthropic = (await import('@anthropic-ai/sdk')).default;
      const client = new Anthropic({ apiKey });

      const prompt =
        channel === 'email'
          ? `Write a concise, warm customer success email to ${account.name} (${account.email}), a $${account.mrr}/mo customer. They haven't logged in for ${account.daysSinceLastLogin} days since encountering the bug "${bug.errorTitle}". Their churn risk score is ${Math.round(account.churnProbability * 100)}%. Keep it under 140 words. No generic placeholders. Return JSON only: { "subject": "...", "body": "..." }`
          : `Write a short Slack message to the ${account.name} team ($${account.mrr}/mo, inactive ${account.daysSinceLastLogin} days). The issue is "${bug.errorTitle}". Under 70 words. Conversational tone. Return JSON only: { "body": "..." }`;

      const msg = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 512,
        messages: [{ role: 'user', content: prompt }],
      });

      const text = msg.content[0].type === 'text' ? msg.content[0].text : '';
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]) as { subject?: string; body?: string };
        return NextResponse.json({
          draft: {
            channel,
            subject: parsed.subject ?? '',
            body: parsed.body ?? '',
          } satisfies OutreachDraft,
        });
      }
    } catch {
      // fall through to fallback
    }
  }

  const draft =
    channel === 'email'
      ? emailFallback(bug.errorTitle, account.name, account.daysSinceLastLogin)
      : slackFallback(bug.errorTitle, account.name, account.daysSinceLastLogin);

  return NextResponse.json({ draft });
}
