import Anthropic from '@anthropic-ai/sdk';
import type { RevenueImpactBug, Playbook } from '@/types';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

// ─── Bug analysis for incident detail page ─────────────────────────────────

export async function generateBugAnalysis(bug: RevenueImpactBug): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return generateFallbackSummary(bug);
  }

  const customerList = bug.affectedPayingCustomers
    .map(c => `${c.name} ($${c.mrr.toLocaleString()}/mo)`)
    .join(', ');

  const churnContext = bug.churnRiskAccounts.length > 0
    ? `${bug.churnRiskAccounts.length} customer(s) haven't logged in since the bug appeared: ${bug.churnRiskAccounts.map(c => `${c.name} (${Math.round(c.churnProbability * 100)}% churn risk)`).join(', ')}.`
    : 'No login drop-off detected yet.';

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 380,
    system: `You are a senior engineering advisor. Analyze bugs by business impact in 3-4 sentences.
Be specific with dollar amounts, customer names, and time context. Be direct, not diplomatic.
Never use bullet points. Output plain prose only.`,
    messages: [{
      role: 'user',
      content: `Analyze this production bug's business impact:

Error: ${bug.errorTitle}
File: ${bug.filePath}
Active for: ${daysSince(bug.firstSeen)} days (first seen: ${new Date(bug.firstSeen).toLocaleDateString()})
Event count: ${bug.eventCount.toLocaleString()} occurrences
Affected paying customers: ${bug.affectedPayingCustomers.length} accounts
Monthly revenue at risk: $${bug.totalMrrAtRisk.toLocaleString()}
Customer details: ${customerList}
${churnContext}
Expected ARR loss if unresolved: $${bug.fixRoi.expectedArrLossIfUnfixed.toLocaleString()}
Fix effort: ${bug.fixRoi.effortEstimate}`,
    }],
  });

  return (message.content[0] as { type: string; text: string }).text;
}

// ─── Daily digest summary ──────────────────────────────────────────────────

export async function generateDailyDigest(
  bugs: RevenueImpactBug[],
  totalMrr: number
): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return `${bugs.length} active bugs putting $${totalMrr.toLocaleString()} MRR at risk. Top priority: ${bugs[0]?.errorTitle ?? 'none'}.`;
  }

  const top3 = bugs.slice(0, 3).map((b, i) =>
    `${i + 1}. ${b.errorTitle} — $${b.totalMrrAtRisk.toLocaleString()} MRR, ${Math.floor((Date.now() - new Date(b.firstSeen).getTime()) / 86400000)}d old`
  ).join('\n');

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 200,
    system: 'Write a 2-sentence engineering team briefing. Focus on urgency and business impact. No fluff.',
    messages: [{
      role: 'user',
      content: `Daily bug digest. Total MRR at risk: $${totalMrr.toLocaleString()} across ${bugs.length} bugs.\n\nTop 3:\n${top3}`,
    }],
  });

  return (message.content[0] as { type: string; text: string }).text;
}

// ─── Fix Playbook ─────────────────────────────────────────────────────────

export async function generateFixPlaybook(bug: RevenueImpactBug): Promise<Playbook> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return generateFallbackPlaybook(bug);
  }

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 900,
    system: 'You are a senior software engineer. Return ONLY valid JSON — no markdown fences, no backticks, no explanation.',
    messages: [{
      role: 'user',
      content: `Generate a technical fix playbook for this production bug. Return ONLY valid JSON.

Error: ${bug.errorTitle}
File: ${bug.filePath}
Message: ${bug.errorMessage}
Active for: ${daysSince(bug.firstSeen)} days (${bug.eventCount.toLocaleString()} events)
Effort estimate: ${bug.fixRoi.effortEstimate}
Affected paying customers: ${bug.affectedPayingCustomers.length}

Return exactly this JSON shape (no extra fields):
{
  "rootCause": "one concise sentence hypothesis about the root cause",
  "affectedServices": ["service1", "service2", "service3"],
  "investigationSteps": ["step 1", "step 2", "step 3", "step 4"],
  "fixRecommendation": "2-3 sentences describing the fix",
  "verificationSteps": ["verification step 1", "verification step 2"],
  "suggestedOwner": "role description e.g. Backend Engineer (Payments team)",
  "timeEstimate": "e.g. 2-4 hours"
}`,
    }],
  });

  const raw = (message.content[0] as { type: string; text: string }).text.trim();
  try {
    return JSON.parse(raw) as Playbook;
  } catch {
    return generateFallbackPlaybook(bug);
  }
}

// ─── Fallbacks ─────────────────────────────────────────────────────────────

function generateFallbackSummary(bug: RevenueImpactBug): string {
  const days = daysSince(bug.firstSeen);
  const topCustomer = bug.affectedPayingCustomers[0];
  const churnNote = bug.churnRiskAccounts.length > 0
    ? ` ${bug.churnRiskAccounts.length} account(s) haven't logged in since the bug appeared — churn risk is elevated.`
    : '';

  return `This ${bug.riskLevel}-severity error has been active for ${days} day${days !== 1 ? 's' : ''} and is affecting ${bug.affectedPayingCustomers.length} paying customer${bug.affectedPayingCustomers.length !== 1 ? 's' : ''}, putting $${bug.totalMrrAtRisk.toLocaleString()} MRR at risk.${topCustomer ? ` The largest affected account is ${topCustomer.name} at $${topCustomer.mrr.toLocaleString()}/mo.` : ''}${churnNote} If left unresolved, the estimated ARR impact is $${bug.fixRoi.expectedArrLossIfUnfixed.toLocaleString()}.`;
}

function generateFallbackPlaybook(bug: RevenueImpactBug): Playbook {
  const title = bug.errorTitle.toLowerCase();
  const isTimeout = title.includes('timeout') || title.includes('network');
  const isAuth = title.includes('auth') || title.includes('sso') || title.includes('saml');
  const isRange = title.includes('rangeerror') || title.includes('stack');
  const isUi = bug.filePath.includes('component') || bug.filePath.endsWith('.tsx');
  const effort = bug.fixRoi.effortEstimate;
  const hoursMap: Record<string, string> = { low: '1-3', medium: '3-6', high: '6-12' };

  if (isTimeout) {
    return {
      rootCause: 'External service timeout caused by missing retry logic or connection pool exhaustion under load.',
      affectedServices: ['API Gateway', 'External Service SDK', 'Queue Worker'],
      investigationSteps: [
        'Check external service dashboard for outage or degraded performance windows',
        'Review connection pool configuration and current utilization metrics',
        'Compare nginx/load balancer timeout settings against service SLA guarantees',
        'Search logs for correlated DB connection or memory spikes at time of first occurrence',
      ],
      fixRecommendation: `Implement retry logic with exponential backoff (max 3 retries, starting at 1s). Add circuit breaker to fail fast when the dependency is degraded. Set an alert at 80% of the timeout threshold to catch degradation early.`,
      verificationSteps: [
        'Load test the endpoint at 2× normal traffic volume to confirm stability under pressure',
        'Monitor error rate for 24 hours post-deploy before closing the incident',
      ],
      suggestedOwner: 'Backend Engineer (Payments / Integrations)',
      timeEstimate: `${hoursMap[effort]} hours`,
    };
  }

  if (isAuth) {
    return {
      rootCause: 'Authentication redirect loop caused by misconfigured callback URL or session state mismatch in the SAML/OAuth flow.',
      affectedServices: ['Auth Service', 'SSO Identity Provider', 'Session Store'],
      investigationSteps: [
        'Audit callback URL configuration for every configured identity provider',
        'Check session cookie domain, path, and SameSite settings',
        'Test with concurrent login sessions to identify race conditions',
        'Verify redirect URL allowlist includes all production and staging origins',
      ],
      fixRecommendation: 'Add redirect loop detection with a maximum redirect counter (cap at 3). Validate the callback URL against an allowlist before redirecting. Implement CSRF protection via a state parameter in the OAuth flow.',
      verificationSteps: [
        'Test SSO login flow with all configured IdPs in production',
        'Verify behavior is correct for first-login and re-auth flows',
      ],
      suggestedOwner: 'Backend Engineer (Auth / Security)',
      timeEstimate: `${hoursMap[effort]} hours`,
    };
  }

  if (isRange) {
    return {
      rootCause: 'Stack overflow caused by unbounded recursion or circular reference in the component\'s rendering or data processing logic.',
      affectedServices: ['Frontend Renderer', 'Data Processing Layer'],
      investigationSteps: [
        'Reproduce with a large dataset matching affected customer accounts',
        'Add depth tracking to identify recursive call entry point',
        'Check for circular object references in the data passed to the component',
        'Profile memory allocation to confirm unbounded recursion pattern',
      ],
      fixRecommendation: 'Replace recursive algorithm with an iterative approach using an explicit stack. Add a recursion depth guard that throws a descriptive error at a safe limit. Consider virtualizing the list if the primary trigger is dataset size.',
      verificationSteps: [
        'Test with datasets from all affected customers (HiveApp, LoopTools)',
        'Add a regression test that asserts correct behavior at 10k+ rows',
      ],
      suggestedOwner: 'Frontend Engineer (Data Grid)',
      timeEstimate: `${hoursMap[effort]} hours`,
    };
  }

  return {
    rootCause: `Unhandled edge case in ${bug.filePath.split('/').pop() ?? 'the component'} when processing a specific input combination or missing API response shape.`,
    affectedServices: [isUi ? 'Frontend' : 'Backend API', 'Data Layer'],
    investigationSteps: [
      'Reproduce locally using Sentry event breadcrumbs and request context',
      'Add defensive logging around the failure point to capture the bad input',
      'Check recent git history for changes to this file or its dependencies',
      'Review API contract changes that may have removed expected fields',
    ],
    fixRecommendation: 'Add null/undefined guards at the point of failure with meaningful fallback behavior. Consider adding an error boundary around the affected component to prevent cascading failures.',
    verificationSteps: [
      'Write a regression test covering the identified edge case input',
      'Verify fix with affected customer account data in staging',
    ],
    suggestedOwner: `${isUi ? 'Frontend' : 'Full-stack'} Engineer`,
    timeEstimate: `${hoursMap[effort]} hours`,
  };
}
