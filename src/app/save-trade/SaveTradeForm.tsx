"use client";

import { useActionState, useState } from "react";
import { createTradeAction, type SaveTradeActionState } from "./actions";

export type StrategyOption = {
  _id: string;
  strategy_name: string;
  status: string;
};

type SetupGrade = "satisfying" | "okay" | "not-satisfying" | "frustrated";

const initialState: SaveTradeActionState = {
  success: false,
  message: "",
};

const QUICK_SYMBOLS = [
  "XAUUSD",
  "BTCUSDT",
  "NAS100",
  "NIFTY",
  ,
  "BANKNIFTY",
  "SENSEX",
];

const MISTAKE_OPTIONS = [
  { label: "None (Followed Plan)", value: "none" },
  { label: "FOMO Entry", value: "fomo" },
  { label: "Moved Stop Loss", value: "moved-sl" },
  { label: "Early Exit", value: "early-exit" },
  { label: "Over-leveraged", value: "over-leveraged" },
  { label: "Revenge Trade", value: "revenge-trade" },
  { label: "Over Trading", value: "over-trading" },
];

function getFormattedDateTimeNow() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = String(now.getFullYear());
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
}

export default function SaveTradeForm({
  strategies,
}: {
  strategies: StrategyOption[];
}) {
  const [accountType, setAccountType] = useState<"real" | "paper">("real");
  const [strategyId, setStrategyId] = useState(strategies[0]?._id || "");
  const [symbol, setSymbol] = useState("XAUUSD");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [session, setSession] = useState("london");
  const [status, setStatus] = useState<"open" | "closed" | "breakeven">(
    "closed",
  );

  const [entryTime, setEntryTime] = useState(getFormattedDateTimeNow);
  const [exitTime, setExitTime] = useState(getFormattedDateTimeNow);

  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [lotSize, setLotSize] = useState("0.10");

  const [netPnl, setNetPnl] = useState("");
  const [rMultiple, setRMultiple] = useState("");
  const [outcome, setOutcome] = useState<
    "win" | "loss" | "breakeven" | "running"
  >("win");

  const [setupGrade, setSetupGrade] = useState<SetupGrade>("satisfying");
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>(["none"]);
  const [fileName, setFileName] = useState("");
  const [notes, setNotes] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const toggleMistake = (value: string) => {
    if (value === "none") {
      setSelectedMistakes(["none"]);
      return;
    }
    setSelectedMistakes((prev) => {
      const withoutNone = prev.filter((item) => item !== "none");
      return withoutNone.includes(value)
        ? withoutNone.filter((item) => item !== value)
        : [...withoutNone, value];
    });
  };

  const [state, formAction, isPending] = useActionState(
    async (prevState: SaveTradeActionState, formData: FormData) => {
      setDismissed(false);
      const result = await createTradeAction(prevState, formData);
      if (result.success) {
        const currentNow = getFormattedDateTimeNow();
        setStopLoss("");
        setTakeProfit("");
        setNetPnl("");
        setRMultiple("");
        setEntryTime(currentNow);
        setExitTime(currentNow);
        setSetupGrade("satisfying");
        setSelectedMistakes(["none"]);
        setFileName("");
        setNotes("");
        setFormKey((k) => k + 1);
      }
      return result;
    },
    initialState,
  );

  return (
    <form key={formKey} action={formAction} className="space-y-4 sm:space-y-5">
      {/* Fixed Over-The-Top Neon Toast Banner */}
      {state.message && !dismissed && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg animate-in fade-in slide-in-from-top-3 duration-200">
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm font-semibold backdrop-blur-xl ${
              state.success
                ? "border-emerald-400/70 bg-[#071a14]/95 text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.4)]"
                : "border-rose-400/70 bg-[#1c0910]/95 text-rose-300 shadow-[0_0_30px_rgba(244,63,94,0.4)]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  state.success
                    ? "bg-emerald-400 shadow-[0_0_10px_#34d399]"
                    : "bg-rose-400 shadow-[0_0_10px_#fb7185]"
                }`}
              />
              <span>{state.message}</span>
            </div>

            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-lg px-2 py-1 font-mono text-xs opacity-75 hover:opacity-100 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* CARD 1: Account Mode & Playbook Strategy */}
      <section className="rounded-2xl border border-cyan-500/25 bg-[#0c1019]/90 backdrop-blur-xl p-4 sm:p-6 space-y-4 shadow-[0_0_30px_rgba(6,182,212,0.08)]">
        {/* Real Money vs Paper Trading Toggle */}
        <div>
          <input type="hidden" name="account_type" value={accountType} />
          <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
            Execution Mode
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setAccountType("real")}
              className={`min-h-[46px] flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                accountType === "real"
                  ? "border-emerald-400 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.35)]"
                  : "border-slate-800 bg-[#080b11] text-slate-400 hover:border-slate-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  accountType === "real"
                    ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    : "bg-slate-600"
                }`}
              />
              Real Money
            </button>

            <button
              type="button"
              onClick={() => setAccountType("paper")}
              className={`min-h-[46px] flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                accountType === "paper"
                  ? "border-fuchsia-400 bg-fuchsia-500/15 text-fuchsia-300 shadow-[0_0_16px_rgba(217,70,239,0.35)]"
                  : "border-slate-800 bg-[#080b11] text-slate-400 hover:border-slate-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  accountType === "paper"
                    ? "bg-fuchsia-400 shadow-[0_0_8px_#e879f9]"
                    : "bg-slate-600"
                }`}
              />
              Paper Trading
            </button>
          </div>
        </div>

        {/* Strategy Select */}
        <div>
          <label
            htmlFor="strategy_id"
            className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2"
          >
            Playbook Strategy <span className="text-cyan-400">*</span>
          </label>
          <select
            id="strategy_id"
            name="strategy_id"
            required
            value={strategyId}
            onChange={(e) => setStrategyId(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-3 text-sm text-slate-100 outline-none focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.2)]"
          >
            {strategies.length === 0 && (
              <option value="">No strategies found — create one first</option>
            )}
            {strategies.map((s) => (
              <option key={s._id} value={s._id}>
                {s.strategy_name} ({s.status.toUpperCase()})
              </option>
            ))}
          </select>
        </div>

        {/* Symbol + Quick Chips */}
        <div>
          <label
            htmlFor="symbol"
            className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2"
          >
            Symbol / Pair <span className="text-cyan-400">*</span>
          </label>
          <input
            id="symbol"
            name="symbol"
            type="text"
            required
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            placeholder="XAUUSD"
            className="min-h-[48px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-2.5 font-mono text-base font-semibold uppercase text-cyan-300 placeholder-slate-600 outline-none focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.2)]"
          />
          <div className="flex gap-1.5 overflow-x-auto pt-2 pb-0.5 no-scrollbar">
            {QUICK_SYMBOLS.map((ticker) =>
              ticker ? (
                <button
                  key={ticker}
                  type="button"
                  onClick={() => setSymbol(ticker)}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-xs transition cursor-pointer ${
                    symbol === ticker
                      ? "border-cyan-400/70 bg-cyan-500/15 text-cyan-300"
                      : "border-slate-800 bg-[#080b11] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {ticker}
                </button>
              ) : null,
            )}
          </div>
        </div>

        {/* Direction: Long vs Short */}
        <div>
          <input type="hidden" name="direction" value={direction} />
          <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
            Direction
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDirection("long")}
              className={`min-h-[46px] rounded-xl border font-mono text-sm font-bold uppercase tracking-wider transition cursor-pointer ${
                direction === "long"
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.3)]"
                  : "border-slate-800 bg-[#080b11] text-slate-400"
              }`}
            >
              ▲ Long / Buy
            </button>
            <button
              type="button"
              onClick={() => setDirection("short")}
              className={`min-h-[46px] rounded-xl border font-mono text-sm font-bold uppercase tracking-wider transition cursor-pointer ${
                direction === "short"
                  ? "border-rose-400 bg-rose-500/20 text-rose-300 shadow-[0_0_18px_rgba(244,63,94,0.3)]"
                  : "border-slate-800 bg-[#080b11] text-slate-400"
              }`}
            >
              ▼ Short / Sell
            </button>
          </div>
        </div>

        {/* Session & Status */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="session"
              className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2"
            >
              Session
            </label>
            <select
              id="session"
              name="session"
              value={session}
              onChange={(e) => setSession(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-400"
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
            <label
              htmlFor="status"
              className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2"
            >
              Trade Status
            </label>
            <select
              id="status"
              name="status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "open" | "closed" | "breakeven")
              }
              className="min-h-[46px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-400"
            >
              <option value="closed">Closed</option>
              <option value="open">Open / Running</option>
              <option value="breakeven">Breakeven</option>
            </select>
          </div>
        </div>
      </section>

      {/* CARD 2: Risk Levels, Size & Timing */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0c1019]/90 backdrop-blur-xl p-4 sm:p-6 space-y-4">
        <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400">
          02 // Risk & Timing
        </h2>

        {/* Stop Loss & Take Profit */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="stop_loss"
              className="block text-[11px] font-mono uppercase tracking-wider text-rose-400/90 mb-1.5"
            >
              Stop Loss <span className="text-cyan-400">*</span>
            </label>
            <input
              id="stop_loss"
              name="stop_loss"
              type="number"
              step="any"
              inputMode="decimal"
              required
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              placeholder="2645.00"
              className="min-h-[46px] w-full rounded-xl border border-rose-500/30 bg-[#080b11] px-3.5 py-2.5 font-mono text-sm text-rose-200 outline-none focus:border-rose-400"
            />
          </div>

          <div>
            <label
              htmlFor="take_profit"
              className="block text-[11px] font-mono uppercase tracking-wider text-emerald-400/90 mb-1.5"
            >
              Take Profit
            </label>
            <input
              id="take_profit"
              name="take_profit"
              type="number"
              step="any"
              inputMode="decimal"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
              placeholder="2665.00"
              className="min-h-[46px] w-full rounded-xl border border-emerald-500/30 bg-[#080b11] px-3.5 py-2.5 font-mono text-sm text-emerald-200 outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        {/* Lot Size */}
        <div>
          <label
            htmlFor="lot_size"
            className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5"
          >
            Lot / Position Size <span className="text-cyan-400">*</span>
          </label>
          <input
            id="lot_size"
            name="lot_size"
            type="number"
            step="any"
            inputMode="decimal"
            required
            value={lotSize}
            onChange={(e) => setLotSize(e.target.value)}
            placeholder="0.10"
            className="min-h-[46px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-2.5 font-mono text-sm text-slate-100 outline-none focus:border-cyan-400"
          />
        </div>

        {/* Entry & Exit Timestamps (DD-MM-YYYY HH:mm) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="entry_time"
                className="block text-[11px] font-mono uppercase tracking-wider text-slate-400"
              >
                Entry Time (DD-MM-YYYY)
              </label>
              <button
                type="button"
                onClick={() => setEntryTime(getFormattedDateTimeNow())}
                className="font-mono text-[10px] text-cyan-400 hover:underline cursor-pointer"
              >
                Now
              </button>
            </div>
            <input
              id="entry_time"
              name="entry_time"
              type="text"
              value={entryTime}
              onChange={(e) => setEntryTime(e.target.value)}
              placeholder="04-12-2026 18:06"
              className="min-h-[46px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-2.5 font-mono text-xs text-slate-200 outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="exit_time"
                className="block text-[11px] font-mono uppercase tracking-wider text-slate-400"
              >
                Exit Time (DD-MM-YYYY)
              </label>
              <button
                type="button"
                onClick={() => setExitTime(getFormattedDateTimeNow())}
                className="font-mono text-[10px] text-cyan-400 hover:underline cursor-pointer"
              >
                Now
              </button>
            </div>
            <input
              id="exit_time"
              name="exit_time"
              type="text"
              value={exitTime}
              onChange={(e) => setExitTime(e.target.value)}
              placeholder="04-12-2026 18:06"
              className="min-h-[46px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-2.5 font-mono text-xs text-slate-200 outline-none focus:border-cyan-400"
            />
          </div>
        </div>
      </section>

      {/* CARD 3: Performance & Outcome */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0c1019]/90 backdrop-blur-xl p-4 sm:p-6 space-y-4">
        <h2 className="text-xs font-mono uppercase tracking-widest text-fuchsia-400">
          03 // Outcome & P&L
        </h2>

        {/* Outcome Pills */}
        <div>
          <input type="hidden" name="outcome" value={outcome} />
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                {
                  label: "Win",
                  value: "win",
                  active:
                    "border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]",
                },
                {
                  label: "Loss",
                  value: "loss",
                  active:
                    "border-rose-400 bg-rose-500/20 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.3)]",
                },
                {
                  label: "BE",
                  value: "breakeven",
                  active:
                    "border-amber-400 bg-amber-500/20 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)]",
                },
                {
                  label: "Open",
                  value: "running",
                  active:
                    "border-cyan-400 bg-cyan-500/20 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.3)]",
                },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setOutcome(item.value)}
                className={`min-h-[42px] rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  outcome === item.value
                    ? item.active
                    : "border-slate-800 bg-[#080b11] text-slate-400"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Net P&L & R-Multiple */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="net_pnl"
              className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5"
            >
              Net P&L (₹)
            </label>
            <input
              id="net_pnl"
              name="net_pnl"
              type="number"
              step="any"
              inputMode="decimal"
              value={netPnl}
              onChange={(e) => setNetPnl(e.target.value)}
              placeholder="115.00"
              className="min-h-[46px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-2.5 font-mono text-sm text-slate-100 outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label
              htmlFor="r_multiple"
              className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5"
            >
              R-Multiple
            </label>
            <input
              id="r_multiple"
              name="r_multiple"
              type="number"
              step="any"
              inputMode="decimal"
              value={rMultiple}
              onChange={(e) => setRMultiple(e.target.value)}
              placeholder="2.1"
              className="min-h-[46px] w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-2.5 font-mono text-sm text-slate-100 outline-none focus:border-cyan-400"
            />
          </div>
        </div>
      </section>

      {/* CARD 4: Psychology, Grade & Screenshot */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0c1019]/90 backdrop-blur-xl p-4 sm:p-6 space-y-4">
        <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400">
          04 // Psychology & Chart
        </h2>

        {/* Setup Grade / Psychological Feel */}
        <div>
          <input type="hidden" name="setup_grade" value={setupGrade} />
          <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
            Setup Grade
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                {
                  label: "Satisfying",
                  value: "satisfying",
                  active:
                    "border-emerald-400 bg-emerald-500/15 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)]",
                },
                {
                  label: "Okay",
                  value: "okay",
                  active:
                    "border-cyan-400 bg-cyan-500/15 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)]",
                },
                {
                  label: "Not Satisfying",
                  value: "not-satisfying",
                  active:
                    "border-amber-400 bg-amber-500/15 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.3)]",
                },
                {
                  label: "Frustrated",
                  value: "frustrated",
                  active:
                    "border-rose-400 bg-rose-500/15 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.3)]",
                },
              ] as const
            ).map((grade) => (
              <button
                key={grade.value}
                type="button"
                onClick={() => setSetupGrade(grade.value)}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold tracking-wide transition cursor-pointer ${
                  setupGrade === grade.value
                    ? grade.active
                    : "border-slate-800 bg-[#080b11] text-slate-400 hover:border-slate-700"
                }`}
              >
                {grade.label}
              </button>
            ))}
          </div>
        </div>

        {/* Execution Mistakes Multi-Select Chips */}
        <div>
          <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
            Execution Discipline
          </label>
          <div className="flex flex-wrap gap-2">
            {MISTAKE_OPTIONS.map((m) => {
              const active = selectedMistakes.includes(m.value);
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => toggleMistake(m.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                    active
                      ? m.value === "none"
                        ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-300"
                        : "border-amber-400/70 bg-amber-500/15 text-amber-300"
                      : "border-slate-800 bg-[#080b11] text-slate-400"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
          {selectedMistakes.map((val) => (
            <input key={val} type="hidden" name="mistakes" value={val} />
          ))}
        </div>

        {/* Chart Screenshot Upload */}
        <div>
          <label
            htmlFor="chart_screenshot"
            className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2"
          >
            Chart Snapshot
          </label>
          <label
            htmlFor="chart_screenshot"
            className="flex min-h-[52px] w-full items-center justify-between rounded-xl border border-dashed border-cyan-500/40 bg-[#080b11] px-4 py-3 text-xs text-slate-300 hover:border-cyan-400 transition cursor-pointer"
          >
            <span className="truncate font-mono text-cyan-300">
              {fileName || "Tap to upload TradingView screenshot..."}
            </span>
            <span className="ml-3 shrink-0 rounded-lg bg-cyan-500/15 px-2.5 py-1 font-mono text-[11px] text-cyan-300">
              Browse
            </span>
          </label>
          <input
            id="chart_screenshot"
            name="chart_screenshot"
            type="file"
            accept="image/*"
            onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
            className="sr-only"
          />
        </div>

        {/* Trade Notes */}
        <div>
          <label
            htmlFor="notes"
            className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2"
          >
            Notes & Reflections
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Why did you take this setup? How did you manage emotions?"
            className="w-full rounded-xl border border-slate-700/80 bg-[#080b11] px-3.5 py-3 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-cyan-400"
          />
        </div>
      </section>

      {/* Sticky Bottom Submit Bar on Mobile / Inline on Desktop */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-cyan-500/20 bg-[#06080d]/90 backdrop-blur-xl p-3.5 sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <button
          type="submit"
          disabled={isPending || strategies.length === 0}
          className="min-h-[50px] w-full rounded-xl bg-gradient-to-r from-cyan-400 via-sky-500 to-fuchsia-500 px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_25px_rgba(6,182,212,0.45)] transition hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isPending
            ? "Saving Trade..."
            : `Save ${accountType === "paper" ? "Paper" : "Live"} Trade`}
        </button>
      </div>
    </form>
  );
}
