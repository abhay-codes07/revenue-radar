// Coral SQL queries — all cross-source joins that power RevenueRadar

export const REVENUE_IMPACT_QUERY = `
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
  ss.status                     AS subscription_status,
  sc.metadata->>'lastLoginAt'   AS last_login_at
FROM sentry.issues se
JOIN stripe.customers sc
  ON se.user_emails CONTAINS sc.email
JOIN stripe.subscriptions ss
  ON ss.customer = sc.id
WHERE ss.status = 'active'
  AND se.status = 'unresolved'
  AND se.lastSeen > NOW() - INTERVAL '30 days'
ORDER BY mrr DESC
`;

export const CHURN_RISK_QUERY = `
SELECT
  sc.id                           AS customer_id,
  sc.email                        AS email,
  sc.name                         AS name,
  ss.amount / 100.0               AS mrr,
  se.id                           AS sentry_error_id,
  se.title                        AS bug_title,
  se.firstSeen                    AS bug_first_seen,
  sc.metadata->>'lastLoginAt'     AS customer_last_login,
  DATE_DIFF('day', sc.metadata->>'lastLoginAt', NOW()) AS days_since_login
FROM sentry.issues se
JOIN stripe.customers sc
  ON se.user_emails CONTAINS sc.email
JOIN stripe.subscriptions ss
  ON ss.customer = sc.id
WHERE ss.status = 'active'
  AND se.status = 'unresolved'
  AND sc.metadata->>'lastLoginAt' < se.firstSeen
ORDER BY mrr DESC
`;

export const GITHUB_ISSUE_QUERY = `
SELECT
  gi.number     AS issue_number,
  gi.title      AS issue_title,
  gi.html_url   AS issue_url,
  gi.state      AS issue_state,
  gi.assignee   AS assignee
FROM github.issues gi
WHERE gi.title LIKE :pattern
   OR gi.body  LIKE :pattern
   AND gi.state = 'open'
LIMIT 5
`;

export const LINEAR_TICKET_QUERY = `
SELECT
  li.id           AS ticket_id,
  li.title        AS ticket_title,
  li.url          AS ticket_url,
  li.priority     AS priority,
  li.assignee     AS assignee
FROM linear.issues li
WHERE li.title LIKE :pattern
   OR li.description LIKE :pattern
LIMIT 3
`;

export const DASHBOARD_METRICS_QUERY = `
SELECT
  COUNT(DISTINCT se.id)                                          AS active_bug_count,
  SUM(ss.amount / 100.0)                                         AS total_mrr_at_risk,
  COUNT(DISTINCT CASE WHEN ss.amount / 100.0 > 50000 THEN se.id END) AS critical_bug_count
FROM sentry.issues se
JOIN stripe.customers sc
  ON se.user_emails CONTAINS sc.email
JOIN stripe.subscriptions ss
  ON ss.customer = sc.id
WHERE ss.status = 'active'
  AND se.status = 'unresolved'
  AND se.lastSeen > NOW() - INTERVAL '30 days'
`;
