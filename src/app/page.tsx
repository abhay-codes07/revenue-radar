import { TrendingDown, Activity, Shield } from 'lucide-react';
import { BugBoard } from '@/components/BugBoard';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950">
      <header className="border-b border-zinc-800 bg-zinc-950/90 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-4">

          {/* Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative w-8 h-8 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center justify-center">
              <TrendingDown className="w-4 h-4 text-red-400" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500" />
            </div>
            <div>
              <h1 className="text-base font-bold text-zinc-100 leading-none tracking-tight">
                RevenueRadar
              </h1>
              <p className="text-xs text-zinc-500 leading-none mt-0.5">Bug Impact Intelligence</p>
            </div>
          </div>

          {/* Center: tagline */}
          <p className="hidden md:block text-xs text-zinc-600 text-center">
            Rank bugs by MRR at risk, not technical severity
          </p>

          {/* Right: badges */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 border border-green-500/20">
              <Activity className="w-3 h-3 text-green-400" />
              <span className="text-xs text-green-400 font-medium">Live</span>
            </span>
            <span className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/20">
              <Shield className="w-3 h-3 text-violet-400" />
              <span className="text-xs text-violet-400 font-medium">AI-powered</span>
            </span>
            <div className="flex items-center gap-1.5 text-xs text-zinc-600">
              <span className="font-semibold text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700">
                Coral
              </span>
              <span>+</span>
              <span className="font-semibold text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700">
                Claude
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-zinc-100">Revenue Impact Dashboard</h2>
          <p className="text-zinc-400 mt-1.5 text-sm max-w-2xl">
            Active bugs ranked by MRR at risk — joins Sentry error data with Stripe paying customers
            via Coral cross-source SQL. AI triage powered by Claude.
          </p>
        </div>
        <BugBoard />
      </div>
    </main>
  );
}
