'use client'

import { useActionState, useState } from 'react'
import { updateTradeAction, type UpdateTradeActionState } from './actions'

export type StrategyOption = {
  _id: string
  strategy_name: string
  status: string
}

export type OpenTradeItem = {
  _id: string
  account_type?: 'real' | 'paper'
  symbol: string
  direction: 'long' | 'short'
  session?: string
  status: 'open' | 'closed' | 'breakeven'
  entry_time?: string
  exit_time?: string
  risk_taken?: number
  target?: number
  stop_loss?: number
  take_profit?: number
  lot_size: number
  net_pnl?: number
  r_multiple?: number
  outcome?: 'win' | 'loss' | 'breakeven' | 'running'
  setup_grade?: 'satisfying' | 'okay' | 'not-satisfying' | 'frustrated'
  mistakes?: string[]
  notes?: string
  strategy_id?: string
  strategy_name?: string
  screenshot_url?: string
}

const initialState: UpdateTradeActionState = {
  success: false,
  message: '',
}

const MISTAKE_OPTIONS = [
  { label: 'None (Followed Plan)', value: 'none' },
  { label: 'FOMO Entry', value: 'fomo' },
  { label: 'Moved Stop Loss', value: 'moved-sl' },
  { label: 'Early Exit', value: 'early-exit' },
  { label: 'Over-leveraged', value: 'over-leveraged' },
  { label: 'Revenge Trade', value: 'revenge-trade' },
  { label: 'Over Trading', value: 'over-trading' },
]

function formatToDDMMYYYY(isoString?: string, fallbackToNow = false): string {
  const date = isoString ? new Date(isoString) : fallbackToNow ? new Date() : null
  if (!date || isNaN(date.getTime())) return ''

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)

  const get = (type: string) => parts.find((p) => p.type === type)?.value || ''
  return `${get('day')}-${get('month')}-${get('year')} ${get('hour')}:${get('minute')}`
}

export default function OpenTradesClient({
  initialTrades,
  strategies,
}: {
  initialTrades: OpenTradeItem[]
  strategies: StrategyOption[]
}) {
  const [selectedTrade, setSelectedTrade] = useState<OpenTradeItem | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [modeFilter, setModeFilter] = useState<'all' | 'real' | 'paper'>('all')

  const [accountType, setAccountType] = useState<'real' | 'paper'>('real')
  const [strategyId, setStrategyId] = useState('')
  const [symbol, setSymbol] = useState('')
  const [direction, setDirection] = useState<'long' | 'short'>('long')
  const [session, setSession] = useState('london')
  const [status, setStatus] = useState<'open' | 'closed' | 'breakeven'>('open')
  const [entryTime, setEntryTime] = useState('')
  const [exitTime, setExitTime] = useState('')
  const [riskTaken, setRiskTaken] = useState('')
  const [target, setTarget] = useState('')
  const [lotSize, setLotSize] = useState('')
  const [netPnl, setNetPnl] = useState('')
  const [rMultiple, setRMultiple] = useState('')
  const [outcome, setOutcome] = useState<'win' | 'loss' | 'breakeven' | 'running'>('running')
  const [setupGrade, setSetupGrade] = useState<
    'satisfying' | 'okay' | 'not-satisfying' | 'frustrated'
  >('satisfying')
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>(['none'])
  const [fileName, setFileName] = useState('')
  const [notes, setNotes] = useState('')

  const openEditor = (trade: OpenTradeItem) => {
    setSelectedTrade(trade)
    setAccountType(trade.account_type || 'real')
    setStrategyId(trade.strategy_id || strategies[0]?._id || '')
    setSymbol(trade.symbol || '')
    setDirection(trade.direction || 'long')
    setSession(trade.session || 'london')
    setStatus(trade.status || 'open')
    setEntryTime(formatToDDMMYYYY(trade.entry_time, false))
    setExitTime(formatToDDMMYYYY(trade.exit_time, false))

    const resolvedRisk = trade.risk_taken ?? trade.stop_loss
    const resolvedTarget = trade.target ?? trade.take_profit
    setRiskTaken(resolvedRisk !== undefined ? String(resolvedRisk) : '')
    setTarget(resolvedTarget !== undefined ? String(resolvedTarget) : '')

    setLotSize(trade.lot_size !== undefined ? String(trade.lot_size) : '')
    setNetPnl(trade.net_pnl !== undefined ? String(trade.net_pnl) : '')
    setRMultiple(trade.r_multiple !== undefined ? String(trade.r_multiple) : '')
    setOutcome(trade.outcome || 'running')
    setSetupGrade(trade.setup_grade || 'satisfying')
    setSelectedMistakes(
      trade.mistakes && trade.mistakes.length > 0 ? trade.mistakes : ['none']
    )
    setFileName('')
    setNotes(trade.notes || '')
  }

  const toggleMistake = (value: string) => {
    if (value === 'none') {
      setSelectedMistakes(['none'])
      return
    }
    setSelectedMistakes((prev) => {
      const withoutNone = prev.filter((item) => item !== 'none')
      return withoutNone.includes(value)
        ? withoutNone.filter((item) => item !== value)
        : [...withoutNone, value]
    })
  }

  const [state, formAction, isPending] = useActionState(
    async (prevState: UpdateTradeActionState, formData: FormData) => {
      setDismissed(false)
      const intent = formData.get('submit_intent')?.toString()
      if (intent === 'close') {
        formData.set('status', 'closed')
        if (!formData.get('exit_time')?.toString().trim()) {
          formData.set('exit_time', formatToDDMMYYYY(undefined, true))
        }
      }
      const result = await updateTradeAction(prevState, formData)
      if (result.success) {
        setSelectedTrade(null)
      }
      return result
    },
    initialState
  )

  const filteredTrades = initialTrades.filter((t) => {
    if (modeFilter === 'all') return true
    return (t.account_type || 'real') === modeFilter
  })

  return (
    <>
      {/* Fixed Over-The-Top Neon Toast Banner */}
      {state.message && !dismissed && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg">
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm font-semibold backdrop-blur-xl ${
              state.success
                ? 'border-emerald-400/70 bg-[#071a14]/95 text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.4)]'
                : 'border-rose-400/70 bg-[#1c0910]/95 text-rose-300 shadow-[0_0_30px_rgba(244,63,94,0.4)]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  state.success
                    ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]'
                    : 'bg-rose-400 shadow-[0_0_10px_#fb7185]'
                }`}
              />
              <span>{state.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="shrink-0 rounded-lg px-2 py-1 font-mono text-xs opacity-75 hover:opacity-100 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Mode Filter Tabs */}
      <div className="flex gap-2 mb-4">
        {(
          [
            { label: 'All Open', value: 'all' },
            { label: 'Real Money', value: 'real' },
            { label: 'Paper', value: 'paper' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setModeFilter(tab.value)}
            className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition cursor-pointer ${
              modeFilter === tab.value
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 shadow-[0_0_14px_rgba(6,182,212,0.25)]'
                : 'border-slate-800 bg-[#0b0f17] text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table Header: Date | Trade | Status */}
      <div className="rounded-2xl border border-cyan-500/25 bg-[#0c1019]/90 backdrop-blur-xl overflow-hidden shadow-[0_0_35px_rgba(6,182,212,0.08)]">
        <div className="grid grid-cols-12 border-b border-slate-800/90 bg-[#080b11] px-4 py-3 text-[11px] font-mono uppercase tracking-wider text-slate-400">
          <div className="col-span-4 sm:col-span-3">Date</div>
          <div className="col-span-5 sm:col-span-6">Trade</div>
          <div className="col-span-3 text-right">Status</div>
        </div>

        {/* Rows */}
        {filteredTrades.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-mono text-sm text-slate-400">No open positions right now.</p>
            <p className="text-xs text-slate-500 mt-1">
              Trades saved with status &quot;Open&quot; appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {filteredTrades.map((trade) => {
              const formatted = formatToDDMMYYYY(trade.entry_time)
              const [datePart, timePart] = formatted.split(' ')
              const isPaper = trade.account_type === 'paper'

              return (
                <button
                  key={trade._id}
                  type="button"
                  onClick={() => openEditor(trade)}
                  className="w-full grid grid-cols-12 items-center px-4 py-4 text-left transition hover:bg-cyan-500/[0.06] active:bg-cyan-500/[0.1] cursor-pointer group"
                >
                  {/* Column 1: Date */}
                  <div className="col-span-4 sm:col-span-3 pr-2">
                    <div className="font-mono text-xs sm:text-sm font-semibold text-slate-200">
                      {datePart || '—'}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {timePart || ''}
                    </div>
                  </div>

                  {/* Column 2: Trade */}
                  <div className="col-span-5 sm:col-span-6 pr-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-sm sm:text-base font-bold text-cyan-300 group-hover:text-cyan-200">
                        {trade.symbol}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          trade.direction === 'long'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {trade.direction}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                          isPaper
                            ? 'bg-fuchsia-500/15 text-fuchsia-300'
                            : 'bg-emerald-500/10 text-emerald-400'
                        }`}
                      >
                        {isPaper ? 'PAPER' : 'LIVE'}
                      </span>
                    </div>
                    <div className="truncate text-xs text-slate-400 mt-0.5">
                      {trade.strategy_name || 'Unassigned Strategy'} • {trade.lot_size} lot
                    </div>
                  </div>

                  {/* Column 3: Status */}
                  <div className="col-span-3 flex items-center justify-end gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.25)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      Open
                    </span>
                    <span className="text-slate-500 group-hover:text-cyan-300 text-xs">
                      ›
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* SLIDE-OVER / MODAL EDITOR FOR SELECTED TRADE */}
      {selectedTrade && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-cyan-500/40 bg-[#0a0e17] p-4 sm:p-6 shadow-[0_0_50px_rgba(6,182,212,0.2)]">
            {/* Modal Sticky Top Header */}
            <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-5 flex items-center justify-between border-b border-slate-800 bg-[#0a0e17]/95 backdrop-blur-md px-4 py-3.5 sm:-mx-6 sm:-mt-6 sm:px-6">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400">
                  Manage Position
                </span>
                <h2 className="text-lg font-bold text-slate-100 font-mono">
                  {selectedTrade.symbol} • {selectedTrade.direction.toUpperCase()}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTrade(null)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-300 hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <form action={formAction} className="space-y-4 pb-4">
              <input type="hidden" name="trade_id" value={selectedTrade._id} />

              {/* Execution Mode */}
              <div>
                <input type="hidden" name="account_type" value={accountType} />
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                  Execution Mode
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAccountType('real')}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      accountType === 'real'
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-[#080b11] text-slate-400'
                    }`}
                  >
                    Real Money
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType('paper')}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      accountType === 'paper'
                        ? 'border-fuchsia-400 bg-fuchsia-500/15 text-fuchsia-300'
                        : 'border-slate-800 bg-[#080b11] text-slate-400'
                    }`}
                  >
                    Paper Trading
                  </button>
                </div>
              </div>

              {/* Strategy & Symbol */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Strategy
                  </label>
                  <select
                    name="strategy_id"
                    value={strategyId}
                    onChange={(e) => setStrategyId(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400"
                  >
                    {strategies.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.strategy_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Symbol
                  </label>
                  <input
                    name="symbol"
                    type="text"
                    required
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                    className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 font-mono text-sm font-bold uppercase text-cyan-300 outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* Direction & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input type="hidden" name="direction" value={direction} />
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Direction
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDirection('long')}
                      className={`min-h-[42px] rounded-xl border font-mono text-xs font-bold uppercase cursor-pointer ${
                        direction === 'long'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                          : 'border-slate-800 bg-[#080b11] text-slate-400'
                      }`}
                    >
                      Long
                    </button>
                    <button
                      type="button"
                      onClick={() => setDirection('short')}
                      className={`min-h-[42px] rounded-xl border font-mono text-xs font-bold uppercase cursor-pointer ${
                        direction === 'short'
                          ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                          : 'border-slate-800 bg-[#080b11] text-slate-400'
                      }`}
                    >
                      Short
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Status
                  </label>
                  <select
                    name="status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'open' | 'closed' | 'breakeven')
                    }
                    className="min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400"
                  >
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="breakeven">Breakeven</option>
                  </select>
                </div>
              </div>

              {/* Session & Lot Size */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Session
                  </label>
                  <select
                    name="session"
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400"
                  >
                    <option value="asian">Asian</option>
                    <option value="london">London</option>
                    <option value="new-york">New York</option>
                    <option value="overlap">LDN / NY Overlap</option>
                    <option value="nifty-9-12">Nifty Morning</option>
                    <option value="nifty-12-3">Nifty Evening</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    Lot Size
                  </label>
                  <input
                    name="lot_size"
                    type="number"
                    step="any"
                    inputMode="decimal"
                    required
                    value={lotSize}
                    onChange={(e) => setLotSize(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 font-mono text-sm text-slate-100 outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* Risk Taken & Target */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-rose-400 mb-1.5">
                    Risk Taken (₹)
                  </label>
                  <input
                    name="risk_taken"
                    type="number"
                    step="any"
                    inputMode="decimal"
                    required
                    value={riskTaken}
                    onChange={(e) => setRiskTaken(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-rose-500/30 bg-[#080b11] px-3 py-2 font-mono text-sm text-rose-200 outline-none focus:border-rose-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-emerald-400 mb-1.5">
                    Target (₹)
                  </label>
                  <input
                    name="target"
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-emerald-500/30 bg-[#080b11] px-3 py-2 font-mono text-sm text-emerald-200 outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Entry & Exit Times (DD-MM-YYYY HH:mm) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between mb-1.5">
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Entry Time
                    </label>
                    <button
                      type="button"
                      onClick={() => setEntryTime(formatToDDMMYYYY(undefined, true))}
                      className="font-mono text-[10px] text-cyan-400 hover:underline cursor-pointer"
                    >
                      Now
                    </button>
                  </div>
                  <input
                    name="entry_time"
                    type="text"
                    value={entryTime}
                    onChange={(e) => setEntryTime(e.target.value)}
                    placeholder="DD-MM-YYYY HH:mm"
                    className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1.5">
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Exit Time
                    </label>
                    <button
                      type="button"
                      onClick={() => setExitTime(formatToDDMMYYYY(undefined, true))}
                      className="font-mono text-[10px] text-cyan-400 hover:underline cursor-pointer"
                    >
                      Now
                    </button>
                  </div>
                  <input
                    name="exit_time"
                    type="text"
                    value={exitTime}
                    onChange={(e) => setExitTime(e.target.value)}
                    placeholder="DD-MM-YYYY HH:mm"
                    className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* Outcome, Net P&L, R-Multiple */}
              <div>
                <input type="hidden" name="outcome" value={outcome} />
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                  Outcome
                </label>
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {(
                    [
                      { label: 'Win', value: 'win' },
                      { label: 'Loss', value: 'loss' },
                      { label: 'BE', value: 'breakeven' },
                      { label: 'Open', value: 'running' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setOutcome(item.value)}
                      className={`min-h-[38px] rounded-xl border text-xs font-semibold cursor-pointer ${
                        outcome === item.value
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                          : 'border-slate-800 bg-[#080b11] text-slate-400'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Net P&amp;L (₹)
                    </label>
                    <input
                      name="net_pnl"
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={netPnl}
                      onChange={(e) => setNetPnl(e.target.value)}
                      placeholder="0.00"
                      className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 font-mono text-sm text-slate-100 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      R-Multiple
                    </label>
                    <input
                      name="r_multiple"
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={rMultiple}
                      onChange={(e) => setRMultiple(e.target.value)}
                      placeholder="1.5"
                      className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2 font-mono text-sm text-slate-100 outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>
              </div>

              {/* Setup Grade */}
              <div>
                <input type="hidden" name="setup_grade" value={setupGrade} />
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                  Setup Grade
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { label: 'Satisfying', value: 'satisfying' },
                      { label: 'Okay', value: 'okay' },
                      { label: 'Not Satisfying', value: 'not-satisfying' },
                      { label: 'Frustrated', value: 'frustrated' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => setSetupGrade(g.value)}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer ${
                        setupGrade === g.value
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                          : 'border-slate-800 bg-[#080b11] text-slate-400'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Execution Mistakes */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                  Execution Discipline
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MISTAKE_OPTIONS.map((m) => {
                    const active = selectedMistakes.includes(m.value)
                    return (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => toggleMistake(m.value)}
                        className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                          active
                            ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-300'
                            : 'border-slate-800 bg-[#080b11] text-slate-400'
                        }`}
                      >
                        {m.label}
                      </button>
                    )
                  })}
                </div>
                {selectedMistakes.map((val) => (
                  <input key={val} type="hidden" name="mistakes" value={val} />
                ))}
              </div>

              {/* Existing Screenshot Preview + Upload Replacement */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                  Chart Screenshot
                </label>
                {selectedTrade.screenshot_url && (
                  <a
                    href={selectedTrade.screenshot_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mb-2 block overflow-hidden rounded-xl border border-slate-800"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedTrade.screenshot_url}
                      alt={`${selectedTrade.symbol} chart`}
                      className="max-h-44 w-full object-cover"
                    />
                  </a>
                )}
                <label
                  htmlFor="edit_chart_screenshot"
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-dashed border-cyan-500/40 bg-[#080b11] px-3.5 py-2.5 text-xs text-slate-300 cursor-pointer"
                >
                  <span className="truncate font-mono text-cyan-300">
                    {fileName ||
                      (selectedTrade.screenshot_url
                        ? 'Replace chart screenshot...'
                        : 'Upload chart screenshot...')}
                  </span>
                  <span className="ml-2 shrink-0 rounded-lg bg-cyan-500/15 px-2 py-1 font-mono text-[10px] text-cyan-300">
                    Browse
                  </span>
                </label>
                <input
                  id="edit_chart_screenshot"
                  name="chart_screenshot"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                  className="sr-only"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                  Notes &amp; Reflections
                </label>
                <textarea
                  name="notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-400"
                />
              </div>

              {/* Dual Action Buttons: Update vs Close Trade */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="submit"
                  name="submit_intent"
                  value="update"
                  disabled={isPending}
                  className="min-h-[48px] rounded-xl border border-cyan-400 bg-cyan-500/15 px-4 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.25)] hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? 'Saving...' : 'Update Trade'}
                </button>

                <button
                  type="submit"
                  name="submit_intent"
                  value="close"
                  disabled={isPending}
                  className="min-h-[48px] rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 px-4 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.4)] hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? 'Closing...' : 'Close Trade'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}