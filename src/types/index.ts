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
  email: string;
  mrr: number;
  daysSinceLastLogin: number;
  churnProbability: number;
  bugTitle: string;
  bugId: string;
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

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low';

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
  totalMrrAtRisk: number;
  riskLevel: RiskLevel;
  githubIssue?: GitHubIssue;
  linearTicket?: LinearTicket;
  churnRiskAccounts: ChurnRiskAccount[];
  fixRoi: FixRoi;
  aiSummary?: string;
  // 7-day daily event counts, oldest → newest (for sparkline)
  eventHistory?: number[];
}

export interface DashboardMetrics {
  totalMrrAtRisk: number;
  activeBugCount: number;
  churnRiskAlertCount: number;
  criticalBugCount: number;
  lastUpdated: string;
}

export interface BugsApiResponse {
  bugs: RevenueImpactBug[];
  metrics: DashboardMetrics;
  timeline: TimelineDataPoint[];
  lastUpdated: string;
}

export interface IncidentApiResponse {
  bug: RevenueImpactBug;
  aiSummary: string;
}

export interface TimelineDataPoint {
  date: string;
  mrrAtRisk: number;
  activeBugs: number;
  newBugsAdded: number;
}

export interface Playbook {
  rootCause: string;
  affectedServices: string[];
  investigationSteps: string[];
  fixRecommendation: string;
  verificationSteps: string[];
  suggestedOwner: string;
  timeEstimate: string;
}

export interface OutreachDraft {
  subject: string;
  body: string;
  channel: 'email' | 'slack';
}

export interface CompoundRisk {
  customerId: string;
  name: string;
  mrr: number;
  bugIds: string[];
  compoundChurnProbability: number;
}
