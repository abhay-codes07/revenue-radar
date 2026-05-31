import { MOCK_BUGS, MOCK_METRICS, ALL_CHURN_RISKS } from './mock-data';
import type { RevenueImpactBug, DashboardMetrics, ChurnRiskAccount } from '@/types';

const USE_MOCK = process.env.USE_MOCK_DATA === 'true' || !process.env.CORAL_API_KEY;

interface CoralQueryResult {
  rows: Record<string, unknown>[];
}

async function coralQuery(sql: string, params?: Record<string, string>): Promise<CoralQueryResult> {
  const baseUrl = process.env.CORAL_BASE_URL ?? 'http://localhost:7777';
  const response = await fetch(`${baseUrl}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.CORAL_API_KEY}`,
    },
    body: JSON.stringify({ sql, params }),
  });

  if (!response.ok) {
    throw new Error(`Coral query failed: ${response.status} ${await response.text()}`);
  }

  return response.json() as Promise<CoralQueryResult>;
}

export async function fetchRevenueBugs(): Promise<{ bugs: RevenueImpactBug[]; metrics: DashboardMetrics }> {
  if (USE_MOCK) {
    return { bugs: MOCK_BUGS, metrics: MOCK_METRICS };
  }

  const { REVENUE_IMPACT_QUERY, DASHBOARD_METRICS_QUERY } = await import('./queries');
  const [bugsResult, metricsResult] = await Promise.all([
    coralQuery(REVENUE_IMPACT_QUERY),
    coralQuery(DASHBOARD_METRICS_QUERY),
  ]);

  const bugs = transformBugRows(bugsResult.rows);
  const metrics = transformMetricsRow(metricsResult.rows[0], bugs);
  return { bugs, metrics };
}

export async function fetchChurnRisks(): Promise<ChurnRiskAccount[]> {
  if (USE_MOCK) return ALL_CHURN_RISKS;

  const { CHURN_RISK_QUERY } = await import('./queries');
  const result = await coralQuery(CHURN_RISK_QUERY);
  return result.rows.map(row => ({
    customerId: String(row.customer_id),
    name: String(row.name),
    email: String(row.email),
    mrr: Number(row.mrr),
    daysSinceLastLogin: Number(row.days_since_login),
    churnProbability: estimateChurnProbability(Number(row.days_since_login), Number(row.mrr)),
    bugTitle: String(row.bug_title),
    bugId: String(row.sentry_error_id),
  }));
}

export async function fetchBugById(id: string): Promise<RevenueImpactBug | null> {
  if (USE_MOCK) return MOCK_BUGS.find(b => b.id === id) ?? null;

  const { bugs } = await fetchRevenueBugs();
  return bugs.find(b => b.id === id) ?? null;
}

export async function runRawQuery(sql: string, params?: Record<string, string>) {
  if (USE_MOCK) return { rows: [], note: 'Mock mode — no real query executed' };
  return coralQuery(sql, params);
}

// ─── Transforms ────────────────────────────────────────────────────────────

function transformBugRows(rows: Record<string, unknown>[]): RevenueImpactBug[] {
  const grouped = new Map<string, RevenueImpactBug>();

  for (const row of rows) {
    const errorId = String(row.sentry_error_id);
    const mrr = Number(row.mrr);

    if (!grouped.has(errorId)) {
      grouped.set(errorId, {
        id: `bug-${errorId}`,
        sentryErrorId: errorId,
        errorTitle: String(row.error_title),
        errorMessage: String(row.error_title),
        filePath: String(row.file_path ?? ''),
        firstSeen: String(row.first_seen),
        lastSeen: String(row.last_seen),
        eventCount: Number(row.event_count),
        affectedUsers: Number(row.affected_users),
        totalMrrAtRisk: 0,
        riskLevel: 'low',
        affectedPayingCustomers: [],
        churnRiskAccounts: [],
        fixRoi: { mrrPreserved: 0, estimatedChurnProbability: 0.2, expectedArrLossIfUnfixed: 0, effortEstimate: 'medium' },
      });
    }

    const bug = grouped.get(errorId)!;
    bug.affectedPayingCustomers.push({
      customerId: String(row.customer_id),
      email: String(row.customer_email),
      name: String(row.customer_name),
      mrr,
      subscriptionStatus: String(row.subscription_status),
      lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
    });
    bug.totalMrrAtRisk += mrr;
  }

  for (const bug of grouped.values()) {
    bug.riskLevel = calcRiskLevel(bug.totalMrrAtRisk);
    bug.fixRoi = calcRoi(bug);
  }

  return [...grouped.values()].sort((a, b) => b.totalMrrAtRisk - a.totalMrrAtRisk);
}

function transformMetricsRow(row: Record<string, unknown> | undefined, bugs: RevenueImpactBug[]): DashboardMetrics {
  if (!row) {
    return {
      totalMrrAtRisk: bugs.reduce((s, b) => s + b.totalMrrAtRisk, 0),
      activeBugCount: bugs.length,
      churnRiskAlertCount: 0,
      criticalBugCount: bugs.filter(b => b.riskLevel === 'critical').length,
      lastUpdated: new Date().toISOString(),
    };
  }
  return {
    totalMrrAtRisk: Number(row.total_mrr_at_risk),
    activeBugCount: Number(row.active_bug_count),
    churnRiskAlertCount: 0,
    criticalBugCount: Number(row.critical_bug_count),
    lastUpdated: new Date().toISOString(),
  };
}

function calcRiskLevel(mrr: number): RevenueImpactBug['riskLevel'] {
  if (mrr >= 50000) return 'critical';
  if (mrr >= 20000) return 'high';
  if (mrr >= 5000) return 'medium';
  return 'low';
}

function calcRoi(bug: RevenueImpactBug): RevenueImpactBug['fixRoi'] {
  const churnProb = estimateChurnProbability(daysSince(bug.firstSeen), bug.totalMrrAtRisk);
  return {
    mrrPreserved: bug.totalMrrAtRisk,
    estimatedChurnProbability: churnProb,
    expectedArrLossIfUnfixed: Math.round(bug.totalMrrAtRisk * churnProb * 12),
    effortEstimate: bug.eventCount > 1000 ? 'high' : bug.eventCount > 300 ? 'medium' : 'low',
  };
}

function estimateChurnProbability(daysSinceLogin: number, mrr: number): number {
  const baseRate = Math.min(0.9, daysSinceLogin * 0.07);
  const mrrFactor = mrr > 20000 ? 0.1 : 0;
  return Math.round((baseRate + mrrFactor) * 100) / 100;
}

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}
