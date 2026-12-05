'use client'

import { useActionState, useState } from 'react'
import { createStrategyAction, type StrategyActionState } from './actions'

type StrategyStatus = 'active' | 'backtesting' | 'paused' | 'retired'

const initialState: StrategyActionState = {
  success: false,
  message: '',
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')

export default function StrategyPage() {
  const [strategyName, setStrategyName] = useState('')
  const [strategyId, setStrategyId] = useState('')
  const [idEditedManually, setIdEditedManually] = useState(false)
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<StrategyStatus>('active')

  // Wrap the Server Action so we reset state directly after completion—no useEffect needed
  const [state, formAction, isPending] = useActionState(
    async (prevState: StrategyActionState, formData: FormData) => {
      const result = await createStrategyAction(prevState, formData)
      if (result.success) {
        setStrategyName('')
        setStrategyId('')
        setIdEditedManually(false)
        setDescription('')
        setStatus('active')
      }
      return result
    },
    initialState
  )

  const handleNameChange = (value: string) => {
    setStrategyName(value)
    if (!idEditedManually) {
      setStrategyId(slugify(value))
    }
  }

  const statusOptions: { label: string; value: StrategyStatus; glow: string }[] = [
    {
      label: 'Active',
      value: 'active',
      glow: 'border-emerald-400 bg-emerald-500/15 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.35)]',
    },
    {
      label: 'Backtesting',
      value: 'backtesting',
      glow: 'border-cyan-400 bg-cyan-500/15 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.35)]',
    },
    {
      label: 'Paused',
      value: 'paused',
      glow: 'border-amber-400 bg-amber-500/15 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.35)]',
    },
    {
      label: 'Retired',
      value: 'retired',
      glow: 'border-rose-400 bg-rose-500/15 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.35)]',
    },
  ]

  return (
    <main className="min-h-screen bg-[#07090e] text-slate-100 flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Ambient Neon Glows */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-fuchsia-500/15 blur-[120px]" />

      <div className="w-full max-w-2xl relative z-10 rounded-2xl border border-cyan-500/30 bg-[#0d111a]/90 backdrop-blur-xl p-8 shadow-[0_0_40px_rgba(6,182,212,0.12)]">
        {/* Header */}
        <div className="mb-8 border-b border-slate-800 pb-5">
          <span className="inline-block text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">
            Playbook // New Edge
          </span>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-cyan-300 via-sky-200 to-fuchsia-400 bg-clip-text text-transparent">
            Save Trading Strategy
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Define your setup parameters and rules before logging executions.
          </p>
        </div>

        {/* Action Feedback Banner */}
        {state.message && (
          <div
            className={`mb-6 rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
              state.success
                ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                : 'border-rose-500/50 bg-rose-500/10 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.2)]'
            }`}
          >
            {state.message}
          </div>
        )}

        <form action={formAction} className="space-y-6">
          {/* Strategy Name */}
          <div>
            <label
              htmlFor="strategy_name"
              className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-2"
            >
              Strategy Name <span className="text-cyan-400">*</span>
            </label>
            <input
              id="strategy_name"
              name="strategy_name"
              type="text"
              required
              minLength={3}
              maxLength={80}
              value={strategyName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., London Session XAU Liquidity Sweep"
              className="w-full rounded-xl border border-slate-700/80 bg-[#090c13] px-4 py-3 text-slate-100 placeholder-slate-600 outline-none transition focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.25)]"
            />
          </div>

          {/* Strategy ID (Auto-generated Slug) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="strategy_id"
                className="block text-xs font-mono uppercase tracking-wider text-slate-300"
              >
                Strategy ID (Slug) <span className="text-cyan-400">*</span>
              </label>
              {idEditedManually && (
                <button
                  type="button"
                  onClick={() => {
                    setIdEditedManually(false)
                    setStrategyId(slugify(strategyName))
                  }}
                  className="text-xs text-cyan-400 hover:underline"
                >
                  Reset to auto-slug
                </button>
              )}
            </div>
            <input
              id="strategy_id"
              name="strategy_id"
              type="text"
              required
              value={strategyId}
              onChange={(e) => {
                setIdEditedManually(true)
                setStrategyId(slugify(e.target.value))
              }}
              placeholder="london-session-xau-liquidity-sweep"
              className="w-full rounded-xl border border-slate-700/80 bg-[#090c13] px-4 py-3 font-mono text-sm text-cyan-300 placeholder-slate-600 outline-none transition focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.25)]"
            />
          </div>

          {/* Status Selector */}
          <div>
            <input type="hidden" name="status" value={status} />
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-2.5">
              Status <span className="text-cyan-400">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {statusOptions.map((opt) => {
                const isSelected = status === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                      isSelected
                        ? opt.glow
                        : 'border-slate-800 bg-[#090c13] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-2"
            >
              Thesis & Execution Rules <span className="text-cyan-400">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              required
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the market structure, session timing, confirmation triggers, and invalidation rules..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#090c13] px-4 py-3 text-slate-100 placeholder-slate-600 outline-none transition focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.25)]"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3.5 text-sm font-semibold uppercase tracking-wider text-slate-950 shadow-[0_0_25px_rgba(6,182,212,0.45)] transition hover:from-cyan-400 hover:to-blue-500 hover:shadow-[0_0_35px_rgba(6,182,212,0.65)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isPending ? 'Encrypting & Saving...' : 'Save Strategy to Playbook'}
          </button>
        </form>
      </div>
    </main>
  )
}