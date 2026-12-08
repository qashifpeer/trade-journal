import Link from 'next/link'
import { writeClient } from '@/src/sanity/lib/client'
import SaveTradeForm, { type StrategyOption } from './SaveTradeForm'

export const dynamic = 'force-dynamic'

export default async function SaveTradePage() {
  const strategies = await writeClient.fetch<StrategyOption[]>(
    `*[_type == "strategy" && status in ["active", "backtesting"]] | order(strategy_name asc) {
      _id,
      strategy_name,
      status
    }`,
    {},
    { cache: 'no-store' }
  )

  return (
    <main className="min-h-screen bg-[#06080d] text-slate-100 pb-28 sm:pb-12 pt-5 sm:pt-10 px-3.5 sm:px-6 relative">
      {/* Dedicated clipped wrapper for Ambient Neon Glows so <main> stays unclipped */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-[110px]" />
        <div className="absolute top-1/2 -right-28 h-80 w-80 rounded-full bg-fuchsia-500/12 blur-[120px]" />
      </div>

      <div className="mx-auto w-full max-w-2xl relative z-10">
        {/* Compact Top Bar */}
        <div className="flex items-center justify-between mb-5 px-1">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
              Execution Log // Entry
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-cyan-300 via-sky-200 to-fuchsia-400 bg-clip-text text-transparent">
              Log Trade
            </h1>
          </div>
          <Link
            href="/strategy"
            className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-mono text-cyan-300 hover:bg-cyan-500/20 transition"
          >
            + Strategy
          </Link>
        </div>

        <SaveTradeForm strategies={strategies} />
      </div>
    </main>
  )
}