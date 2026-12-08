import Link from 'next/link'
import { writeClient } from '@/src/sanity/lib/client'
import OpenTradesClient, {
  type OpenTradeItem,
  type StrategyOption,
} from './OpenTradesClient'

export const dynamic = 'force-dynamic'

export default async function OpenTradesPage() {
  const [openTrades, strategies] = await Promise.all([
    writeClient.fetch<OpenTradeItem[]>(
      `*[_type == "saved-trade" && status == "open"] | order(coalesce(entry_time, _createdAt) desc) {
        _id,
        account_type,
        symbol,
        direction,
        session,
        status,
        entry_time,
        exit_time,
        "risk_taken": coalesce(risk_taken, stop_loss),
        "target": coalesce(target, take_profit),
        lot_size,
        net_pnl,
        r_multiple,
        outcome,
        setup_grade,
        mistakes,
        notes,
        "strategy_id": strategy->_id,
        "strategy_name": strategy->strategy_name,
        "screenshot_url": chart_screenshot.asset->url
      }`,
      {},
      { cache: 'no-store' }
    ),
    writeClient.fetch<StrategyOption[]>(
      `*[_type == "strategy" && status in ["active", "backtesting"]] | order(strategy_name asc) {
        _id,
        strategy_name,
        status
      }`,
      {},
      { cache: 'no-store' }
    ),
  ])

  return (
    <main className="min-h-screen bg-[#06080d] text-slate-100 pb-20 pt-5 sm:pt-10 px-3.5 sm:px-6 relative overflow-x-hidden">
      {/* Ambient Neon Glows */}
      <div className="pointer-events-none fixed -top-28 -left-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-[110px]" />
      <div className="pointer-events-none fixed bottom-10 -right-28 h-80 w-80 rounded-full bg-fuchsia-500/12 blur-[120px]" />

      <div className="mx-auto w-full max-w-3xl relative z-10">
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-6 px-1">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
              Active Positions // Live Monitor
            </span>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-cyan-300 via-sky-200 to-fuchsia-400 bg-clip-text text-transparent">
                Open Trades
              </h1>
              <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.3)]">
                {openTrades.length}
              </span>
            </div>
          </div>

          <Link
            href="/save-trade"
            className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_18px_rgba(6,182,212,0.35)] hover:brightness-110 transition"
          >
            + Log Trade
          </Link>
        </div>

        <OpenTradesClient initialTrades={openTrades} strategies={strategies} />
      </div>
    </main>
  )
}