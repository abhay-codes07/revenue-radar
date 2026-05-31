# RevenueRadar — Technical Specification Document

**Version:** 1.0  
**Date:** 2026-05-15

---

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser (Next.js)                        │
│  Dashboard → BugBoard → BugCard → IncidentDetail                │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP (API Routes)
┌──────────────────────────▼──────────────────────────────────────┐
│                   Next.js API Routes (Edge/Node)                 │
│  /api/bugs          /api/incident/[id]   /api/triage            │
│  /api/digest/send   /api/coral/query     /api/churn-risks        │
└──────────────────────────┬──────────────────────────────────────┘
                           │
           ┌───────────────┼───────────────┐
           │               │               │
┌──────────▼───────┐ ┌─────▼──────┐ ┌─────▼──────────┐
│   Coral Client   │ │ Claude API │ │  Slack Webhook  │
│  (SQL over APIs) │ │ (Analysis) │ │  (Notifications)│
└──────────┬───────┘ └────────────┘ └────────────────┘
           │
    ┌──────┴──────────────────────────────┐
    │         Coral Data Sources           │
    ├──────────────────────────────────────┤
    │  GitHub   Sentry   Stripe   Linear   │
    └──────────────────────────────────────┘
```

---

## 2. Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router) | 15.x |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 3.x |
| Components | shadcn/ui | latest |
| Icons | lucide-react | latest |
| Query Layer | Coral (withcoral) | latest |
| AI | Anthropic Claude API (claude-sonnet-4-6) | latest |
| HTTP Client | Native fetch | — |
| Scheduling | node-cron | 3.x |
| Runtime | Node.js | 20.x |

---

## 3. Directory Structure

```
coral-bean/
├── PRD.md
├── TSD.md
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── components.json          # shadcn config
├── .env.example
├── .env.local               # gitignored
│
├── src/
│   ├── app/
│   │   ├── layout.tsx       # root layout, fonts, providers
│   │   ├── page.tsx         # main dashboard (bug board)
│   │   ├── globals.css
│   │   ├── incident/
│   │   │   └── [id]/
│   │   │       └── page.tsx # incident detail page
│   │   └── api/
│   │       ├── bugs/
│   │       │   └── route.ts         # GET /api/bugs — revenue-ranked bugs
│   │       ├── incident/
│   │       │   └── [id]/
│   │       │       └── route.ts     # GET /api/incident/:id — full detail
│   │       ├── churn-risks/
│   │       │   └── route.ts         # GET /api/churn-risks
│   │       ├── digest/
│   │       │   └── route.ts         # POST /api/digest/send — trigger Slack digest
│   │       ├── triage/
│   │       │   └── route.ts         # POST /api/triage — Sentry webhook handler
│   │       └── coral/
│   │           └── route.ts         # POST /api/coral/query — raw Coral query proxy
│   │
│   ├── components/
│   │   ├── BugBoard.tsx             # main list, sorted by revenue
│   │   ├── BugCard.tsx              # individual bug card with MRR badge
│   │   ├── MetricsHeader.tsx        # top stats: total MRR at risk, bug count
│   │   ├── IncidentDetail.tsx       # full incident view
│   │   ├── ChurnRiskAlert.tsx       # churn risk banner
│   │   ├── RoiCalculator.tsx        # fix ROI display
│   │   ├── AiSummary.tsx            # Claude-generated analysis block
│   │   └── SlackDigestPreview.tsx   # preview of what digest will say
│   │
│   ├── lib/
│   │   ├── coral.ts                 # Coral client + query executor
│   │   ├── queries.ts               # all SQL query strings
│   │   ├── claude.ts                # Claude API wrapper
│   │   ├── slack.ts                 # Slack webhook sender
│   │   ├── transforms.ts            # raw Coral results → typed domain objects
│   │   └── mock-data.ts             # realistic mock data for demo/dev
│   │
│   └── types/
│       └── index.ts                 # all shared TypeScript interfaces
```

---

## 4. Data Models

### 4.1 Core Types (`src/types/index.ts`)

```typescript
export interface RevenueImpactBug {
  id: string;
  sentryErrorId: string;
  errorMessage: string;
  errorTitle: string;
  filePath: string;
  firstSeen: string;
  lastSeen: string;
  eventCount: number;
  affectedUsers: number;
  affectedPayingCustomers: AffectedCustomer[];
  totalMrrAtRisk: number;           // sum of affected customers' MRR
  riskLevel: 'critical' | 'high' | 'medium' | 'low';
  githubIssue?: GitHubIssue;
  linearTicket?: LinearTicket;
  churnRiskAccounts: ChurnRiskAccount[];
  fixRoi: FixRoi;
}

export interface AffectedCustomer {
  customerId: string;
  email: string;
  name: string;
  mrr: number;
  subscriptionStatus: string;
  lastLoginAt: string | null;
}

export interface ChurnRiskAccount {
  customerId: string;
  name: string;
  mrr: number;
  daysSinceLastLogin: number;
  churnProbability: number;         // 0-1
}

export interface FixRoi {
  mrrPreserved: number;
  estimatedChurnProbability: number;
  expectedArrLossIfUnfixed: number;
  effortEstimate: 'low' | 'medium' | 'high';
}

export interface GitHubIssue {
  number: number;
  title: string;
  url: string;
  state: string;
  assignee: string | null;
}

export interface LinearTicket {
  id: string;
  title: string;
  url: string;
  priority: string;
  assignee: string | null;
}

export interface DashboardMetrics {
  totalMrrAtRisk: number;
  activeBugCount: number;
  churnRiskAlertCount: number;
  criticalBugCount: number;
  lastUpdated: string;
}
```

---

## 5. Coral SQL Queries

All queries live in `src/lib/queries.ts` and are executed via the Coral client.

### 5.1 Primary Revenue Impact Query

The flagship query — joins Sentry errors with Stripe customers:

```sql
SELECT
  se.id                         AS sentry_error_id,
  se.title                      AS error_title,
  se.culprit                    AS file_path,
  se.firstSeen                  AS first_seen,
  se.lastSeen                   AS last_seen,
  se.count                      AS event_count,
  se.userCount                  AS affected_users,
  sc.id                         AS customer_id,
  sc.email                      AS customer_email,
  sc.name                       AS customer_name,
  ss.amount / 100.0             AS mrr,
  ss.status                     AS subscription_status
FROM sentry.issues se
JOIN stripe.customers sc
  ON se.user_emails CONTAINS sc.email
JOIN stripe.subscriptions ss
  ON ss.customer = sc.id
WHERE ss.status = 'active'
  AND se.status = 'unresolved'
  AND se.lastSeen > NOW() - INTERVAL '30 days'
ORDER BY mrr DESC
```

### 5.2 Churn Risk Query

```sql
SELECT
  sc.id             AS customer_id,
  sc.email          AS email,
  sc.name           AS name,
  ss.amount / 100.0 AS mrr,
  se.id             AS sentry_error_id,
  se.firstSeen      AS bug_first_seen,
  sc.lastLogin      AS customer_last_login
FROM sentry.issues se
JOIN stripe.customers sc
  ON se.user_emails CONTAINS sc.email
JOIN stripe.subscriptions ss
  ON ss.customer = sc.id
WHERE ss.status = 'active'
  AND se.status = 'unresolved'
  AND sc.lastLogin < se.firstSeen
ORDER BY mrr DESC
```

### 5.3 GitHub Issue Enrichment Query

```sql
SELECT
  gi.number     AS issue_number,
  gi.title      AS issue_title,
  gi.html_url   AS issue_url,
  gi.state      AS issue_state,
  gi.assignee   AS assignee
FROM github.issues gi
WHERE gi.title LIKE :error_pattern
   OR gi.body  LIKE :error_pattern
LIMIT 5
```

### 5.4 Linear Ticket Enrichment Query

```sql
SELECT
  li.id           AS ticket_id,
  li.title        AS ticket_title,
  li.url          AS ticket_url,
  li.priority     AS priority,
  li.assignee     AS assignee
FROM linear.issues li
WHERE li.title LIKE :error_pattern
   OR li.description LIKE :error_pattern
LIMIT 3
```

### 5.5 Dashboard Metrics Aggregate

```sql
SELECT
  COUNT(DISTINCT se.id)                       AS active_bug_count,
  SUM(ss.amount / 100.0)                      AS total_mrr_at_risk,
  COUNT(DISTINCT CASE
    WHEN SUM(ss.amount / 100.0) > 50000
    THEN se.id END)                           AS critical_bug_count
FROM sentry.issues se
JOIN stripe.customers sc ON se.user_emails CONTAINS sc.email
JOIN stripe.subscriptions ss ON ss.customer = sc.id
WHERE ss.status = 'active'
  AND se.status = 'unresolved'
```

---

## 6. API Route Specifications

### `GET /api/bugs`

Returns revenue-ranked list of all active bugs.

**Response:**
```json
{
  "bugs": [RevenueImpactBug[]],
  "metrics": DashboardMetrics,
  "lastUpdated": "2026-05-26T09:00:00Z"
}
```

**Caching:** 60-second revalidation (Next.js `revalidate`)

### `GET /api/incident/[id]`

Returns full detail for a single bug including AI summary.

**Response:**
```json
{
  "bug": RevenueImpactBug,
  "aiSummary": string,
  "slackHistory": string[]
}
```

### `GET /api/churn-risks`

Returns accounts at churn risk due to active bugs.

**Response:**
```json
{
  "accounts": ChurnRiskAccount[]
}
```

### `POST /api/digest/send`

Manually triggers the Slack digest. Also called by the cron job.

**Response:** `{ "ok": true, "messageTs": string }`

### `POST /api/triage`

Sentry webhook endpoint. Called when a new error fires.

**Body (Sentry webhook format):**
```json
{ "action": "created", "data": { "issue": { ... } } }
```

**Response:** `{ "ok": true, "mrrAtRisk": number }`

---

## 7. Coral Client Implementation

```typescript
// src/lib/coral.ts
import { createCoralClient } from '@withcoral/sdk';

export const coral = createCoralClient({
  apiKey: process.env.CORAL_API_KEY,
  sources: {
    sentry: { token: process.env.SENTRY_AUTH_TOKEN, org: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT },
    stripe: { secretKey: process.env.STRIPE_SECRET_KEY },
    github: { token: process.env.GITHUB_TOKEN, owner: process.env.GITHUB_OWNER, repo: process.env.GITHUB_REPO },
    linear: { apiKey: process.env.LINEAR_API_KEY },
  }
});

export async function runQuery<T>(sql: string, params?: Record<string, string>): Promise<T[]> {
  return coral.query<T>(sql, params);
}
```

---

## 8. Claude Integration

```typescript
// src/lib/claude.ts
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function generateBugAnalysis(bug: RevenueImpactBug): Promise<string> {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 400,
    system: `You are a senior engineering advisor analyzing bugs by their business impact.
             Be concise, specific, and business-focused. Use dollar amounts and customer names.`,
    messages: [{
      role: 'user',
      content: `Analyze this bug and its business impact in 3-4 sentences:
      
Error: ${bug.errorTitle}
File: ${bug.filePath}
Active for: ${daysSince(bug.firstSeen)} days
Affected paying customers: ${bug.affectedPayingCustomers.length}
Total MRR at risk: $${bug.totalMrrAtRisk.toLocaleString()}
Churn risk accounts: ${bug.churnRiskAccounts.length}
Customer names: ${bug.affectedPayingCustomers.map(c => c.name).join(', ')}`
    }]
  });
  return (response.content[0] as { text: string }).text;
}
```

---

## 9. Slack Digest Format

```typescript
// src/lib/slack.ts
export function buildDigestBlocks(bugs: RevenueImpactBug[], metrics: DashboardMetrics) {
  return [
    { type: 'header', text: { type: 'plain_text', text: `🚨 RevenueRadar — ${new Date().toLocaleDateString()}` } },
    { type: 'section', text: { type: 'mrkdwn', text: `*Total MRR at Risk:* $${metrics.totalMrrAtRisk.toLocaleString()} across *${metrics.activeBugCount} bugs*` } },
    { type: 'divider' },
    ...bugs.slice(0, 3).map(bug => ({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `${riskEmoji(bug.riskLevel)} *[${bug.riskLevel.toUpperCase()}]* ${bug.errorTitle}\n$${bug.totalMrrAtRisk.toLocaleString()} MRR · ${bug.affectedPayingCustomers.length} customers · ${daysSince(bug.firstSeen)}d old`
      }
    }))
  ];
}
```

---

## 10. Environment Variables

```env
# Coral
CORAL_API_KEY=

# Sentry
SENTRY_AUTH_TOKEN=
SENTRY_ORG=
SENTRY_PROJECT=

# Stripe
STRIPE_SECRET_KEY=sk_test_...

# GitHub
GITHUB_TOKEN=
GITHUB_OWNER=
GITHUB_REPO=

# Linear
LINEAR_API_KEY=

# Slack
SLACK_WEBHOOK_URL=
SLACK_CHANNEL=#engineering

# Anthropic
ANTHROPIC_API_KEY=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_DIGEST_SCHEDULE="0 9 * * 1-5"
```

---

## 11. Risk Mitigation

| Risk | Mitigation |
|---|---|
| Coral SDK not yet released | Abstract behind `CoralClient` interface; fallback to direct API calls per source |
| Sentry `user_emails` JOIN with Stripe is approximate | Filter by subscription status + event recency to reduce false positives |
| Free Stripe tier limitations | Use Stripe test mode + seeded test customers |
| Rate limits across sources | Coral handles pagination/rate limiting; add 60s cache on API routes |
| Demo reliability | Ship a `USE_MOCK_DATA=true` flag that returns realistic hardcoded data |

---

## 12. Demo Data Strategy

For the hackathon demo, `mock-data.ts` will contain 15–20 realistic bugs with fabricated but plausible:
- Company names (TechCorp, Acme Analytics, Globex SaaS...)
- MRR values ($3K–$50K range)
- Error messages (real Sentry-style stack traces)
- Customer emails and login histories

Toggle via `USE_MOCK_DATA=true` in `.env.local` so the demo works without real API credentials.
