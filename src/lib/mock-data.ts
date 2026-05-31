import type { RevenueImpactBug, DashboardMetrics, ChurnRiskAccount, TimelineDataPoint } from '@/types';

const now = new Date();
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

export const MOCK_BUGS: RevenueImpactBug[] = [
  {
    id: 'bug-001',
    sentryErrorId: 'SENTRY-4821',
    errorTitle: 'TimeoutError: Stripe webhook processing failed',
    errorMessage: 'TimeoutError: Request to stripe.com timed out after 30000ms',
    filePath: 'src/api/webhooks/stripe.ts:142',
    firstSeen: daysAgo(6),
    lastSeen: daysAgo(0),
    eventCount: 1847,
    affectedUsers: 312,
    totalMrrAtRisk: 127400,
    riskLevel: 'critical',
    affectedPayingCustomers: [
      { customerId: 'cus_techcorp', email: 'admin@techcorp.io', name: 'TechCorp', mrr: 49000, subscriptionStatus: 'active', lastLoginAt: daysAgo(7) },
      { customerId: 'cus_acmean', email: 'billing@acmeanalytics.com', name: 'Acme Analytics', mrr: 42000, subscriptionStatus: 'active', lastLoginAt: daysAgo(3) },
      { customerId: 'cus_globex', email: 'ops@globexsaas.com', name: 'Globex SaaS', mrr: 21000, subscriptionStatus: 'active', lastLoginAt: daysAgo(1) },
      { customerId: 'cus_novatech', email: 'tech@novatech.dev', name: 'NovaTech', mrr: 9800, subscriptionStatus: 'active', lastLoginAt: daysAgo(5) },
      { customerId: 'cus_pixelco', email: 'dev@pixelco.app', name: 'PixelCo', mrr: 5600, subscriptionStatus: 'active', lastLoginAt: daysAgo(2) },
    ],
    churnRiskAccounts: [
      { customerId: 'cus_techcorp', name: 'TechCorp', email: 'admin@techcorp.io', mrr: 49000, daysSinceLastLogin: 7, churnProbability: 0.78, bugTitle: 'TimeoutError: Stripe webhook processing failed', bugId: 'bug-001' },
      { customerId: 'cus_novatech', name: 'NovaTech', email: 'tech@novatech.dev', mrr: 9800, daysSinceLastLogin: 5, churnProbability: 0.61, bugTitle: 'TimeoutError: Stripe webhook processing failed', bugId: 'bug-001' },
    ],
    githubIssue: { number: 1203, title: 'Stripe webhook timeouts under load', url: 'https://github.com/example/app/issues/1203', state: 'open', assignee: 'johndoe' },
    linearTicket: { id: 'ENG-892', title: 'Intermittent Stripe webhook failures', url: 'https://linear.app/example/issue/ENG-892', priority: 'urgent', assignee: 'jane.smith' },
    fixRoi: { mrrPreserved: 127400, estimatedChurnProbability: 0.68, expectedArrLossIfUnfixed: 1038528, effortEstimate: 'medium' },
    eventHistory: [89, 143, 267, 412, 578, 821, 1042], // accelerating — 7 days oldest→newest
  },
  {
    id: 'bug-002',
    sentryErrorId: 'SENTRY-4756',
    errorTitle: 'TypeError: Cannot read properties of undefined (reading \'exportToPDF\')',
    errorMessage: "TypeError: Cannot read properties of undefined (reading 'exportToPDF')",
    filePath: 'src/components/reports/ExportButton.tsx:87',
    firstSeen: daysAgo(11),
    lastSeen: daysAgo(0),
    eventCount: 634,
    affectedUsers: 89,
    totalMrrAtRisk: 43200,
    riskLevel: 'high',
    affectedPayingCustomers: [
      { customerId: 'cus_datasync', email: 'reports@datasync.io', name: 'DataSync', mrr: 18000, subscriptionStatus: 'active', lastLoginAt: daysAgo(12) },
      { customerId: 'cus_cloudbase', email: 'admin@cloudbase.tech', name: 'CloudBase', mrr: 14500, subscriptionStatus: 'active', lastLoginAt: daysAgo(4) },
      { customerId: 'cus_finlabs', email: 'finance@finlabs.co', name: 'FinLabs', mrr: 10700, subscriptionStatus: 'active', lastLoginAt: daysAgo(2) },
    ],
    churnRiskAccounts: [
      { customerId: 'cus_datasync', name: 'DataSync', email: 'reports@datasync.io', mrr: 18000, daysSinceLastLogin: 12, churnProbability: 0.84, bugTitle: "TypeError: Cannot read properties of undefined (reading 'exportToPDF')", bugId: 'bug-002' },
    ],
    githubIssue: { number: 1178, title: 'PDF export crashes for large reports', url: 'https://github.com/example/app/issues/1178', state: 'open', assignee: null },
    linearTicket: { id: 'ENG-841', title: 'PDF export broken for enterprise reports', url: 'https://linear.app/example/issue/ENG-841', priority: 'high', assignee: null },
    fixRoi: { mrrPreserved: 43200, estimatedChurnProbability: 0.74, expectedArrLossIfUnfixed: 383616, effortEstimate: 'low' },
    eventHistory: [71, 68, 74, 69, 65, 62, 58], // slowly declining — bug is intermittent
  },
  {
    id: 'bug-003',
    sentryErrorId: 'SENTRY-4812',
    errorTitle: 'AuthError: SSO callback loop detected',
    errorMessage: 'AuthError: Redirect loop detected in SAML callback handler',
    filePath: 'src/auth/saml/callback.ts:231',
    firstSeen: daysAgo(4),
    lastSeen: daysAgo(0),
    eventCount: 291,
    affectedUsers: 47,
    totalMrrAtRisk: 18300,
    riskLevel: 'high',
    affectedPayingCustomers: [
      { customerId: 'cus_entercorp', email: 'it@entercorp.net', name: 'EnterCorp', mrr: 11200, subscriptionStatus: 'active', lastLoginAt: daysAgo(4) },
      { customerId: 'cus_scale99', email: 'admin@scale99.com', name: 'Scale99', mrr: 7100, subscriptionStatus: 'active', lastLoginAt: daysAgo(1) },
    ],
    churnRiskAccounts: [
      { customerId: 'cus_entercorp', name: 'EnterCorp', email: 'it@entercorp.net', mrr: 11200, daysSinceLastLogin: 4, churnProbability: 0.55, bugTitle: 'AuthError: SSO callback loop detected', bugId: 'bug-003' },
    ],
    githubIssue: { number: 1199, title: 'SAML SSO redirect loop on certain IdPs', url: 'https://github.com/example/app/issues/1199', state: 'open', assignee: 'alice.dev' },
    linearTicket: undefined,
    fixRoi: { mrrPreserved: 18300, estimatedChurnProbability: 0.52, expectedArrLossIfUnfixed: 114192, effortEstimate: 'high' },
    eventHistory: [0, 0, 0, 38, 74, 93, 112], // new and escalating fast
  },
  {
    id: 'bug-004',
    sentryErrorId: 'SENTRY-4743',
    errorTitle: 'RangeError: Maximum call stack size exceeded in DataGrid',
    errorMessage: 'RangeError: Maximum call stack size exceeded',
    filePath: 'src/components/DataGrid/VirtualScroller.tsx:344',
    firstSeen: daysAgo(18),
    lastSeen: daysAgo(1),
    eventCount: 2104,
    affectedUsers: 203,
    totalMrrAtRisk: 9650,
    riskLevel: 'medium',
    affectedPayingCustomers: [
      { customerId: 'cus_hiveapp', email: 'eng@hiveapp.io', name: 'HiveApp', mrr: 5900, subscriptionStatus: 'active', lastLoginAt: daysAgo(2) },
      { customerId: 'cus_looptools', email: 'dev@looptools.com', name: 'LoopTools', mrr: 3750, subscriptionStatus: 'active', lastLoginAt: daysAgo(0) },
    ],
    churnRiskAccounts: [],
    githubIssue: { number: 1155, title: 'DataGrid infinite loop with large datasets', url: 'https://github.com/example/app/issues/1155', state: 'open', assignee: 'bob.eng' },
    linearTicket: { id: 'ENG-817', title: 'DataGrid crashes on 10k+ row tables', url: 'https://linear.app/example/issue/ENG-817', priority: 'medium', assignee: 'bob.eng' },
    fixRoi: { mrrPreserved: 9650, estimatedChurnProbability: 0.22, expectedArrLossIfUnfixed: 25476, effortEstimate: 'medium' },
    eventHistory: [387, 342, 308, 289, 271, 258, 241], // 18-day-old bug, slowly declining
  },
  {
    id: 'bug-005',
    sentryErrorId: 'SENTRY-4798',
    errorTitle: 'NetworkError: Failed to fetch dashboard metrics',
    errorMessage: 'NetworkError: fetch failed — net::ERR_NETWORK_CHANGED',
    filePath: 'src/app/dashboard/page.tsx:56',
    firstSeen: daysAgo(2),
    lastSeen: daysAgo(0),
    eventCount: 118,
    affectedUsers: 34,
    totalMrrAtRisk: 4100,
    riskLevel: 'medium',
    affectedPayingCustomers: [
      { customerId: 'cus_launchpad', email: 'ops@launchpad.dev', name: 'Launchpad', mrr: 2800, subscriptionStatus: 'active', lastLoginAt: daysAgo(0) },
      { customerId: 'cus_buildit', email: 'team@buildit.co', name: 'BuildIt', mrr: 1300, subscriptionStatus: 'active', lastLoginAt: daysAgo(1) },
    ],
    churnRiskAccounts: [],
    githubIssue: undefined,
    linearTicket: { id: 'ENG-889', title: 'Intermittent dashboard load failures', url: 'https://linear.app/example/issue/ENG-889', priority: 'low', assignee: null },
    fixRoi: { mrrPreserved: 4100, estimatedChurnProbability: 0.12, expectedArrLossIfUnfixed: 5904, effortEstimate: 'low' },
    eventHistory: [0, 0, 0, 0, 0, 41, 68], // brand new
  },
];

export const MOCK_METRICS: DashboardMetrics = {
  totalMrrAtRisk: MOCK_BUGS.reduce((sum, b) => sum + b.totalMrrAtRisk, 0),
  activeBugCount: MOCK_BUGS.length,
  churnRiskAlertCount: MOCK_BUGS.flatMap(b => b.churnRiskAccounts).length,
  criticalBugCount: MOCK_BUGS.filter(b => b.riskLevel === 'critical').length,
  lastUpdated: new Date().toISOString(),
};

export const ALL_CHURN_RISKS: ChurnRiskAccount[] = MOCK_BUGS.flatMap(b => b.churnRiskAccounts);

// 30-day revenue timeline — shows how MRR at risk accumulated as bugs appeared
export const REVENUE_TIMELINE: TimelineDataPoint[] = [
  { date: daysAgo(29), mrrAtRisk: 5400, activeBugs: 1, newBugsAdded: 1 },
  { date: daysAgo(27), mrrAtRisk: 5400, activeBugs: 1, newBugsAdded: 0 },
  { date: daysAgo(25), mrrAtRisk: 4100, activeBugs: 1, newBugsAdded: 0 },
  { date: daysAgo(23), mrrAtRisk: 4100, activeBugs: 1, newBugsAdded: 0 },
  { date: daysAgo(21), mrrAtRisk: 4100, activeBugs: 1, newBugsAdded: 0 },
  { date: daysAgo(19), mrrAtRisk: 4100, activeBugs: 1, newBugsAdded: 0 },
  { date: daysAgo(18), mrrAtRisk: 13750, activeBugs: 2, newBugsAdded: 1 }, // DataGrid appears
  { date: daysAgo(16), mrrAtRisk: 13750, activeBugs: 2, newBugsAdded: 0 },
  { date: daysAgo(14), mrrAtRisk: 13750, activeBugs: 2, newBugsAdded: 0 },
  { date: daysAgo(12), mrrAtRisk: 13750, activeBugs: 2, newBugsAdded: 0 },
  { date: daysAgo(11), mrrAtRisk: 56950, activeBugs: 3, newBugsAdded: 1 }, // PDF Export appears
  { date: daysAgo(10), mrrAtRisk: 56950, activeBugs: 3, newBugsAdded: 0 },
  { date: daysAgo(9), mrrAtRisk: 56950, activeBugs: 3, newBugsAdded: 0 },
  { date: daysAgo(8), mrrAtRisk: 56950, activeBugs: 3, newBugsAdded: 0 },
  { date: daysAgo(7), mrrAtRisk: 56950, activeBugs: 3, newBugsAdded: 0 },
  { date: daysAgo(6), mrrAtRisk: 184350, activeBugs: 4, newBugsAdded: 1 }, // Stripe webhook appears
  { date: daysAgo(5), mrrAtRisk: 184350, activeBugs: 4, newBugsAdded: 0 },
  { date: daysAgo(4), mrrAtRisk: 202650, activeBugs: 5, newBugsAdded: 1 }, // SSO appears
  { date: daysAgo(3), mrrAtRisk: 202650, activeBugs: 5, newBugsAdded: 0 },
  { date: daysAgo(2), mrrAtRisk: 202650, activeBugs: 5, newBugsAdded: 1 }, // Dashboard fetch appears
  { date: daysAgo(1), mrrAtRisk: 202650, activeBugs: 5, newBugsAdded: 0 },
  { date: daysAgo(0), mrrAtRisk: 202650, activeBugs: 5, newBugsAdded: 0 },
];
