# RevenueRadar — Product Requirements Document

**Version:** 1.0  
**Date:** 2026-05-15  
**Hackathon:** Pirates of the Coral-bean (WeMakeDevs, May 25–31 2026)  
**Track:** Enterprise Agent

---

## 1. Problem Statement

Engineering teams triage bugs by technical severity — P0, P1, P2. But technical severity has almost no correlation with business impact. A minor 500 error in the checkout flow silently affecting 3 enterprise customers ($150K combined ARR) is far more critical than a P1 UI glitch hitting 10,000 free users. Teams discover this mismatch during quarterly churn reviews — months too late.

The root cause: **error monitoring lives in Sentry, revenue lives in Stripe, tickets live in Linear, and nobody joins them.** RevenueRadar fixes this.

---

## 2. Product Vision

RevenueRadar is an AI agent that continuously answers one question:

> **"Which open bugs are costing us the most money right now?"**

It uses Coral's cross-source SQL query layer to join error monitoring, billing, issue tracking, and communication data into a single revenue-ranked bug board — updated in real time, delivered to where engineers already work (Slack + a web dashboard).

---

## 3. Target Users

| User | Pain Today | What RevenueRadar Gives Them |
|---|---|---|
| Engineering Manager | No idea which bugs affect paying customers | Revenue-sorted bug board, daily digest |
| On-call Engineer | Triages by noise, not by impact | Instant revenue context on every new alert |
| CTO / VP Eng | Learns about churn risks in retros | Proactive churn risk alerts |
| Customer Success | Manually correlates support tickets with engineering | Auto-linked customer + bug view |

---

## 4. Core Features

### 4.1 Revenue-Sorted Bug Board (Dashboard)

A web dashboard showing all open bugs ranked by **monthly revenue at risk** (sum of affected active Stripe customers' MRR).

Each bug card shows:
- Bug title + Sentry error message
- Affected paying customers (count + total MRR at risk)
- Time since first seen / last seen
- Linked GitHub issue / Linear ticket
- Fix ROI estimate: "Fixing this preserves $X ARR"
- Risk level badge: Critical / High / Medium / Low (based on MRR thresholds)

### 4.2 Incident Triage (Real-time)

When a new Sentry alert fires, the agent automatically:
1. Identifies affected user emails from Sentry
2. Cross-references with Stripe to find paying customers in that set
3. Calculates total MRR at risk
4. Posts a triage card to Slack: `[INCIDENT] Checkout 500 — 3 enterprise customers, $47K MRR at risk`
5. Links to the full detail view

### 4.3 Churn Risk Monitor

Flags customers who:
- Are affected by an active bug AND
- Have not logged in since the bug first appeared

Output: "2 customers ($89K ARR) haven't logged in since this bug appeared 4 days ago. Churn risk: HIGH."

### 4.4 Daily Slack Digest

Every morning at 9 AM, posts to a configured Slack channel:

```
🚨 RevenueRadar Morning Brief — May 26

Top 3 bugs threatening revenue:
1. [CRITICAL] Stripe webhook timeout — $127K MRR, 8 customers
2. [HIGH] PDF export crash — $43K MRR, 12 customers  
3. [MEDIUM] SSO login loop — $18K MRR, 3 customers

Total revenue at risk: $188K MRR across 23 bugs
Trending worse: #1 up 34% from yesterday
```

### 4.5 Fix ROI Calculator

For any bug, shows:
- **Revenue saved if fixed today**: sum of affected customers' MRR
- **Churn probability**: estimated % chance affected customers churn in 30 days (AI-generated)
- **Expected ARR loss if not fixed**: MRR × churn probability × 12
- **Engineering effort estimate**: based on error complexity (AI-generated)

### 4.6 AI-Powered Analysis (Claude)

For each bug, Claude synthesizes all Coral query results into a plain-English summary:

> "This checkout 500 error has been active for 6 days and is affecting 3 enterprise accounts (TechCorp, Acme, Globex) who together represent $47K MRR. Two of these customers have open Linear tickets requesting checkout improvements — this bug likely worsens their experience. Based on error frequency trends, this is getting worse, not better. Estimated churn risk for these accounts is HIGH."

---

## 5. Data Sources (via Coral)

| Source | Data Used | Purpose |
|---|---|---|
| **Sentry** | Errors, affected user emails, frequency, first/last seen | Bug detection + user impact |
| **Stripe** | Customer MRR, subscription status, last login | Revenue impact calculation |
| **GitHub** | Open issues, PR status, code owners | Bug linking + fix tracking |
| **Linear** | Tickets, priority, customer tags | Issue context + action items |
| **Slack** | Webhooks (write only) | Digest + incident alerts |

---

## 6. User Experience

### Dashboard Layout
```
┌──────────────────────────────────────────────────────────────┐
│  RevenueRadar                    [Refresh] [Slack Settings]  │
├──────────────────────────────────────────────────────────────┤
│  Total MRR at Risk   Bugs Active   Churn Risk Alerts         │
│  $234,500            47 bugs       3 accounts                │
├──────────────────────────────────────────────────────────────┤
│  [CRITICAL] Stripe webhook timeout                           │
│  $127,000 MRR · 8 customers · 6 days old                    │
│  Sentry: TimeoutError in /api/webhooks/stripe               │
│  [View Detail] [Open GitHub Issue] [Slack Alert]            │
├──────────────────────────────────────────────────────────────┤
│  [HIGH] PDF export crash          ...                        │
└──────────────────────────────────────────────────────────────┘
```

### Incident Detail View
Full page showing: error stack, affected customers list (name + MRR), Slack thread excerpts, linked GitHub/Linear items, AI summary, and churn risk assessment.

---

## 7. Non-Goals (v1)

- No write operations to any upstream system (Coral is read-only by design)
- No support for non-Stripe billing systems (v1)
- No mobile app
- No historical trending charts (v1 — focus on current state)
- No user authentication (single-tenant, local deployment)

---

## 8. Success Metrics

| Metric | Target |
|---|---|
| Bug board load time | < 3 seconds |
| Revenue impact accuracy | Correct for all Stripe active subscriptions |
| Slack digest delivery | Within 1 minute of scheduled time |
| Incident triage alert | Within 30 seconds of Sentry webhook |

---

## 9. Constraints

- **Free tier only**: All integrations must work on free/test plans
- **Read-only**: No mutations to upstream data sources
- **Local deployment**: Runs on developer's machine, no cloud infra required for core functionality
- **Coral-powered**: All cross-source data must flow through Coral SQL queries

---

## 10. Timeline (Hackathon Week)

| Day | Milestone |
|---|---|
| Day 1 (May 25) | Project setup, Coral integration, seed data/mocks |
| Day 2 (May 26) | Core SQL queries, API routes, basic dashboard |
| Day 3 (May 27) | Bug board UI, incident detail view, AI summaries |
| Day 4 (May 28) | Slack digest, churn risk monitor, ROI calculator |
| Day 5 (May 29) | Polish, error handling, loading states |
| Day 6 (May 30) | Demo recording, README, submission prep |
| Day 7 (May 31) | Submit |
