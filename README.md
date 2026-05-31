# RevenueRadar

**Triage bugs by the revenue they put at risk, not by technical severity.**

RevenueRadar is an AI-powered bug impact intelligence dashboard built for the Pirates of the Coral-Bean hackathon (WeMakeDevs). It answers one question engineering teams almost never have a good answer to: *which open bugs are costing us the most money right now?*

Error monitoring lives in Sentry, revenue lives in Stripe, and tickets live in GitHub and Linear. Nobody joins them, so teams triage by P0/P1/P2 noise and discover the expensive bugs months later during churn reviews. RevenueRadar uses Coral's cross-source SQL layer to join all of these into a single revenue-ranked bug board.

## What it does

- **Revenue-ranked bug board** — every open bug sorted by monthly recurring revenue at risk, with a composite priority score
- **Priority Matrix** — an effort-vs-MRR bubble chart that shows the highest-leverage fixes at a glance
- **Churn Risk Monitor** — flags paying customers who stopped logging in after a bug started affecting them
- **Fix ROI Simulator** — estimates ARR preserved and expected loss if a bug is left unfixed
- **AI insights (Claude)** — plain-English analysis of each bug's business impact, with a streamed recommendations panel and an AI-generated fix playbook
- **Slack digest + incident triage** — a daily morning brief and per-incident revenue context posted where engineers already work

## Tech stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS 4
- Coral cross-source SQL (Sentry + Stripe + GitHub + Linear)
- Anthropic Claude SDK for AI analysis and playbooks

## How Coral is used

All cross-source data flows through Coral SQL queries in `src/lib/queries.ts`. The core query joins Sentry issues to Stripe customers on shared user emails, then to active Stripe subscriptions, to compute exactly how much MRR each unresolved error touches. Additional queries surface churn-risk accounts (affected customers whose last login predates the bug) and link bugs to open GitHub issues and Linear tickets. Coral is treated as read-only by design.

## Running locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

The app ships with `USE_MOCK_DATA=true` so it runs end to end without any real credentials, using realistic mock data. To run against real sources, copy `.env.example` to `.env.local` and fill in your Coral, Sentry, Stripe, and Anthropic keys. AI features degrade gracefully to a non-AI summary when `ANTHROPIC_API_KEY` is absent.

## Environment variables

See `.env.example` for the full list. The important ones:

- `USE_MOCK_DATA` — `true` to run on bundled mock data (default for demo)
- `CORAL_API_KEY` / `CORAL_BASE_URL` — Coral cross-source query layer
- `ANTHROPIC_API_KEY` — Claude AI analysis (optional; falls back gracefully)
- `SLACK_WEBHOOK_URL` — daily digest and incident alerts
