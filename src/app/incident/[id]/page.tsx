import { TrendingDown } from 'lucide-react';
import Link from 'next/link';
import { IncidentDetail } from '@/components/IncidentDetail';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function IncidentPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <main className="min-h-screen bg-zinc-950">
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center justify-center">
              <TrendingDown className="w-4 h-4 text-red-400" />
            </div>
            <div>
              <h1 className="text-base font-bold text-zinc-100 leading-none">RevenueRadar</h1>
              <p className="text-xs text-zinc-500 leading-none mt-0.5">Bug Impact Intelligence</p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500">Powered by</span>
            <span className="text-xs font-semibold text-zinc-300 bg-zinc-800 px-2 py-1 rounded">Coral</span>
            <span className="text-xs text-zinc-500">+</span>
            <span className="text-xs font-semibold text-zinc-300 bg-zinc-800 px-2 py-1 rounded">Claude</span>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        <IncidentDetail id={id} />
      </div>
    </main>
  );
}
