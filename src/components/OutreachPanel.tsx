'use client';

import { useState } from 'react';
import { Mail, MessageSquare, Copy, CircleCheck, LoaderCircle, Send } from 'lucide-react';
import type { ChurnRiskAccount, OutreachDraft } from '@/types';
import { formatMrr } from '@/lib/utils';

interface AccountOutreachProps {
  account: ChurnRiskAccount;
  bugId: string;
}

function AccountOutreach({ account, bugId }: AccountOutreachProps) {
  const [draft, setDraft] = useState<OutreachDraft | null>(null);
  const [loading, setLoading] = useState(false);
  const [channel, setChannel] = useState<'email' | 'slack'>('email');
  const [copied, setCopied] = useState(false);

  async function generate(ch: 'email' | 'slack') {
    setChannel(ch);
    setLoading(true);
    setDraft(null);
    try {
      const res = await fetch(`/api/outreach/${bugId}?customerId=${account.customerId}&channel=${ch}`);
      const data = await res.json() as { draft: OutreachDraft };
      setDraft(data.draft);
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!draft) return;
    const text = draft.subject ? `Subject: ${draft.subject}\n\n${draft.body}` : draft.body;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const urgencyColor =
    account.churnProbability >= 0.8 ? 'text-red-400' :
    account.churnProbability >= 0.6 ? 'text-orange-400' : 'text-yellow-400';

  return (
    <div className="border border-zinc-800 rounded-lg p-3 bg-zinc-900/50">
      <div className="flex items-center justify-between mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-zinc-200">{account.name}</p>
            <span className={`text-xs font-bold ${urgencyColor}`}>
              {Math.round(account.churnProbability * 100)}% churn
            </span>
          </div>
          <p className="text-xs text-zinc-500 truncate">{account.email} · {formatMrr(account.mrr)}/mo · silent {account.daysSinceLastLogin}d</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 ml-3">
          <button
            onClick={() => generate('email')}
            disabled={loading}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/25 text-xs text-blue-300 transition-colors disabled:opacity-40"
          >
            <Mail className="w-3 h-3" />
            Email
          </button>
          <button
            onClick={() => generate('slack')}
            disabled={loading}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/25 text-xs text-purple-300 transition-colors disabled:opacity-40"
          >
            <MessageSquare className="w-3 h-3" />
            Slack
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 py-3 justify-center">
          <LoaderCircle className="w-4 h-4 text-zinc-500 animate-spin" />
          <p className="text-xs text-zinc-500">Drafting {channel} with Claude…</p>
        </div>
      )}

      {draft && !loading && (
        <div className="bg-zinc-800/60 rounded-lg p-3 relative mt-1">
          {draft.subject && (
            <p className="text-xs mb-2">
              <span className="text-zinc-500 font-medium">Subject: </span>
              <span className="text-zinc-200">{draft.subject}</span>
            </p>
          )}
          <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap pr-8">{draft.body}</p>
          <button
            onClick={copy}
            className="absolute top-2.5 right-2.5 p-1.5 rounded hover:bg-zinc-700 transition-colors"
            title="Copy to clipboard"
          >
            {copied
              ? <CircleCheck className="w-3.5 h-3.5 text-green-400" />
              : <Copy className="w-3.5 h-3.5 text-zinc-500 hover:text-zinc-300" />
            }
          </button>
        </div>
      )}
    </div>
  );
}

interface OutreachPanelProps {
  accounts: ChurnRiskAccount[];
  bugId: string;
}

export function OutreachPanel({ accounts, bugId }: OutreachPanelProps) {
  if (!accounts.length) return null;

  return (
    <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-5 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Send className="w-4 h-4 text-blue-400" />
        <h2 className="text-sm font-semibold text-blue-300">Customer Outreach</h2>
        <span className="text-xs text-zinc-600 ml-1">— AI-drafted messages for at-risk accounts</span>
      </div>
      <p className="text-xs text-zinc-500 mb-4">
        Click Email or Slack to generate a personalized outreach message for each churn-risk customer.
        Claude drafts these based on the bug context and account profile.
      </p>
      <div className="space-y-3">
        {accounts.map(account => (
          <AccountOutreach key={account.customerId} account={account} bugId={bugId} />
        ))}
      </div>
    </div>
  );
}
