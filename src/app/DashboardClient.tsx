// src/app/DashboardClient.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";

export interface TradeRecord {
  _id: string;
  account_type: "real" | "paper";
  symbol: string;
  direction: "long" | "short";
  session?: "asian" | "london" | "new-york" | "overlap";
  status: "open" | "closed" | "breakeven";
  entry_time: string; // ISO datetime
  exit_time?: string;
  lot_size: number;
  net_pnl?: number;
  r_multiple?: number;
  outcome?: "win" | "loss" | "breakeven" | "running";
  setup_grade?: "satisfying" | "okay" | "not-satisfying" | "frustrated";
  mistakes?: string[];
  notes?: string;
  strategyName: string;
  strategyId: string;
}

export interface StrategyRecord {
  _id: string;
  strategy_id: string;
  strategy_name: string;
  status: string;
}

interface DashboardClientProps {
  initialTrades: TradeRecord[];
  strategies: StrategyRecord[];
}

const MISTAKE_LABELS: Record<string, string> = {
  fomo: "FOMO Entry",
  "moved-sl": "Moved Stop Loss",
  "early-exit": "Early Exit",
  "over-leveraged": "Over-leveraged",
  "revenge-trade": "Revenge Trade",
  "over-trading": "Over Trading",
};

const SESSION_LABELS: Record<string, string> = {
  asian: "Asian",
  london: "London",
  "new-york": "New York",
  overlap: "London / NY Overlap",
};

function formatDDMMYYYY(isoString?: string): string {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatTimeHHMM(isoString?: string): string {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatINR(amount: number): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return `${sign}₹${Math.abs(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function DashboardClient({
  initialTrades,
  strategies,
}: DashboardClientProps) {
  const [accountFilter, setAccountFilter] = useState<"real" | "paper" | "all">(
    "real"
  );

  const todayStr = useMemo(() => formatDDMMYYYY(new Date().toISOString()), []);

  const filteredTrades = useMemo(() => {
    if (accountFilter === "all") return initialTrades;
    return initialTrades.filter((t) => t.account_type === accountFilter);
  }, [initialTrades, accountFilter]);

  const stats = useMemo(() => {
    const openTrades = filteredTrades.filter(
      (t) => t.status === "open" || t.outcome === "running"
    );
    const closedTrades = filteredTrades.filter(
      (t) => t.status !== "open" && t.outcome !== "running"
    );

    let netPnl = 0;
    let grossProfit = 0;
    let grossLoss = 0;
    let wins = 0;
    let losses = 0;
    let breakevens = 0;

    let totalR = 0;
    let rCount = 0;

    // Today's session
    let todayPnl = 0;
    let todayTradesCount = 0;
    let todayFrustratedCount = 0;
    let todayRevengeOrOvertrade = 0;

    // Direction edge
    const directionStats = {
      long: { count: 0, wins: 0, pnl: 0 },
      short: { count: 0, wins: 0, pnl: 0 },
    };

    // Setup Grade buckets (exact schema values)
    const gradeMap: Record<
      string,
      { label: string; count: number; wins: number; pnl: number; badge: string }
    > = {
      satisfying: {
        label: "Satisfying",
        count: 0,
        wins: 0,
        pnl: 0,
        badge: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
      },
      okay: {
        label: "Okay",
        count: 0,
        wins: 0,
        pnl: 0,
        badge: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
      },
      "not-satisfying": {
        label: "Not Satisfying",
        count: 0,
        wins: 0,
        pnl: 0,
        badge: "text-amber-400 border-amber-500/30 bg-amber-500/10",
      },
      frustrated: {
        label: "Frustrated",
        count: 0,
        wins: 0,
        pnl: 0,
        badge: "text-rose-400 border-rose-500/30 bg-rose-500/10",
      },
    };

    // Mistake tag aggregation
    const mistakeBreakdown: Record<
      string,
      { key: string; label: string; count: number; pnl: number }
    > = {};

    // Session aggregation
    const sessionBreakdown: Record<
      string,
      { key: string; label: string; count: number; wins: number; pnl: number }
    > = {};

    // Strategy aggregation
    const strategyStats: Record<
      string,
      { name: string; trades: number; wins: number; pnl: number; totalR: number }
    > = {};

    // Check today's trades (both open & closed for emotional guardrails)
    for (const t of filteredTrades) {
      if (formatDDMMYYYY(t.entry_time) === todayStr) {
        todayTradesCount += 1;
        if (t.status !== "open" && t.outcome !== "running") {
          todayPnl += Number(t.net_pnl || 0);
        }
        if (t.setup_grade === "frustrated") todayFrustratedCount += 1;
        if (
          t.mistakes?.includes("revenge-trade") ||
          t.mistakes?.includes("over-trading")
        ) {
          todayRevengeOrOvertrade += 1;
        }
      }
    }

    // Aggregate closed trades
    for (const t of closedTrades) {
      const val = Number(t.net_pnl || 0);
      netPnl += val;

      const isWin =
        t.outcome === "win" || (!t.outcome && t.status === "closed" && val > 0);
      const isLoss =
        t.outcome === "loss" ||
        (!t.outcome && t.status === "closed" && val < 0);

      if (isWin) {
        wins += 1;
        grossProfit += Math.abs(val);
      } else if (isLoss) {
        losses += 1;
        grossLoss += Math.abs(val);
      } else {
        breakevens += 1;
      }

      if (typeof t.r_multiple === "number") {
        totalR += t.r_multiple;
        rCount += 1;
      }

      // Direction
      if (t.direction === "long" || t.direction === "short") {
        directionStats[t.direction].count += 1;
        directionStats[t.direction].pnl += val;
        if (isWin) directionStats[t.direction].wins += 1;
      }

      // Setup Grade
      const gKey =
        t.setup_grade && gradeMap[t.setup_grade] ? t.setup_grade : "okay";
      gradeMap[gKey].count += 1;
      gradeMap[gKey].pnl += val;
      if (isWin) gradeMap[gKey].wins += 1;

      // Mistakes array (ignore 'none')
      const actualMistakes = (t.mistakes || []).filter((m) => m !== "none");
      for (const m of actualMistakes) {
        if (!mistakeBreakdown[m]) {
          mistakeBreakdown[m] = {
            key: m,
            label: MISTAKE_LABELS[m] || m,
            count: 0,
            pnl: 0,
          };
        }
        mistakeBreakdown[m].count += 1;
        mistakeBreakdown[m].pnl += val;
      }

      // Session
      if (t.session) {
        if (!sessionBreakdown[t.session]) {
          sessionBreakdown[t.session] = {
            key: t.session,
            label: SESSION_LABELS[t.session] || t.session,
            count: 0,
            wins: 0,
            pnl: 0,
          };
        }
        sessionBreakdown[t.session].count += 1;
        sessionBreakdown[t.session].pnl += val;
        if (isWin) sessionBreakdown[t.session].wins += 1;
      }

      // Strategy
      const sName = t.strategyName || "Unassigned";
      if (!strategyStats[sName]) {
        strategyStats[sName] = {
          name: sName,
          trades: 0,
          wins: 0,
          pnl: 0,
          totalR: 0,
        };
      }
      strategyStats[sName].trades += 1;
      strategyStats[sName].pnl += val;
      if (isWin) strategyStats[sName].wins += 1;
      if (typeof t.r_multiple === "number") {
        strategyStats[sName].totalR += t.r_multiple;
      }
    }

    const decisive = wins + losses;
    const winRate = decisive > 0 ? Math.round((wins / decisive) * 100) : 0;
    const avgR = rCount > 0 ? (totalR / rCount).toFixed(2) : "0.00";
    const profitFactor =
      grossLoss > 0
        ? (grossProfit / grossLoss).toFixed(2)
        : grossProfit > 0
        ? "∞"
        : "0.00";

    const sortedMistakes = Object.values(mistakeBreakdown).sort(
      (a, b) => b.count - a.count
    );
    const sortedSessions = Object.values(sessionBreakdown).sort(
      (a, b) => b.pnl - a.pnl
    );
    const sortedStrategies = Object.values(strategyStats).sort(
      (a, b) => b.pnl - a.pnl
    );

    const totalMistakeOccurrences = sortedMistakes.reduce(
      (acc, m) => acc + m.count,
      0
    );

    return {
      openCount: openTrades.length,
      closedCount: closedTrades.length,
      netPnl,
      grossProfit,
      grossLoss,
      wins,
      losses,
      breakevens,
      winRate,
      avgR,
      profitFactor,
      todayPnl,
      todayTradesCount,
      todayFrustratedCount,
      todayRevengeOrOvertrade,
      directionStats,
      gradeList: Object.values(gradeMap),
      sortedMistakes,
      totalMistakeOccurrences,
      sortedSessions,
      sortedStrategies,
    };
  }, [filteredTrades, todayStr]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20">
      {/* Sticky Neon Command Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              <h1 className="text-xl font-bold tracking-tight text-white">
                Trade Journal Analytics
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Today: <span className="font-mono text-slate-300">{todayStr}</span>{" "}
              • {strategies.filter((s) => s.status === "active").length} Active
              Playbooks
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/save-trade"
              className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400"
            >
              + Log Trade
            </Link>
            <Link
              href="/open-trades"
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20"
            >
              Open ({stats.openCount})
            </Link>
            <Link
              href="/all-trades"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600"
            >
              All Trades
            </Link>
            <Link
              href="/strategy"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600"
            >
              Strategies
            </Link>
          </div>
        </div>

        {/* Account Type Switcher */}
        <div className="mx-auto flex max-w-6xl items-center justify-between border-t border-slate-900 px-4 py-2.5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Account Mode
          </span>
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
            {(["real", "paper", "all"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setAccountFilter(mode)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  accountFilter === mode
                    ? mode === "real"
                      ? "bg-emerald-500/20 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                      : mode === "paper"
                      ? "bg-cyan-500/20 text-cyan-300"
                      : "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {mode === "real"
                  ? "Real Money"
                  : mode === "paper"
                  ? "Paper Demo"
                  : "Combined"}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6">
        {/* Live Behavioral Guardrail Banner */}
        {(stats.todayFrustratedCount > 0 ||
          stats.todayRevengeOrOvertrade > 0) && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.15)]">
            <p className="text-sm font-semibold text-rose-300">
              Discipline Guardrail Triggered Today ({todayStr})
            </p>
            <p className="mt-0.5 text-xs text-rose-200/80">
              You have logged {stats.todayFrustratedCount} &ldquo;Frustrated&rdquo;
              setup(s) and {stats.todayRevengeOrOvertrade} Revenge/Over-trading
              tag(s) today. Pause execution and review your checklist before
              placing another order.
            </p>
          </div>
        )}

        {/* ROW 1: Core Financial & Expectancy KPIs */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {/* Net P&L (₹) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-xs font-medium text-slate-400">Net P&amp;L (₹)</p>
            <p
              className={`mt-1.5 font-mono text-xl font-bold tracking-tight sm:text-2xl ${
                stats.netPnl > 0
                  ? "text-emerald-400"
                  : stats.netPnl < 0
                  ? "text-rose-400"
                  : "text-slate-200"
              }`}
            >
              {formatINR(stats.netPnl)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {stats.closedCount} closed • PF {stats.profitFactor}
            </p>
          </div>

          {/* Win Rate */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-xs font-medium text-slate-400">Win Rate</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-cyan-400 sm:text-2xl">
              {stats.winRate}%
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              <span className="text-emerald-400">{stats.wins}W</span> •{" "}
              <span className="text-rose-400">{stats.losses}L</span> •{" "}
              <span>{stats.breakevens}BE</span>
            </p>
          </div>

          {/* Average R-Multiple */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-xs font-medium text-slate-400">Avg R-Multiple</p>
            <p
              className={`mt-1.5 font-mono text-xl font-bold sm:text-2xl ${
                Number(stats.avgR) > 0
                  ? "text-purple-400"
                  : Number(stats.avgR) < 0
                  ? "text-rose-400"
                  : "text-slate-300"
              }`}
            >
              {Number(stats.avgR) > 0 ? `+${stats.avgR}R` : `${stats.avgR}R`}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Long: {stats.directionStats.long.count} • Short:{" "}
              {stats.directionStats.short.count}
            </p>
          </div>

          {/* Today's Session Pulse */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-xs font-medium text-slate-400">
              Today&apos;s P&amp;L
            </p>
            <p
              className={`mt-1.5 font-mono text-xl font-bold sm:text-2xl ${
                stats.todayPnl > 0
                  ? "text-emerald-400"
                  : stats.todayPnl < 0
                  ? "text-rose-400"
                  : "text-slate-200"
              }`}
            >
              {formatINR(stats.todayPnl)}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {stats.todayTradesCount} logged today • {stats.openCount} open
            </p>
          </div>
        </section>

        {/* ROW 2: Execution Mistakes Breakdown & Setup Grade Psychology */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Mistakes Frequency & Cost Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Execution Mistakes Breakdown
                </h2>
                <p className="text-xs text-slate-400">
                  Frequency and ₹ impact of tagged execution leaks
                </p>
              </div>
              <span className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-300">
                {stats.totalMistakeOccurrences} tags
              </span>
            </div>

            {stats.sortedMistakes.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center">
                <p className="text-sm font-medium text-emerald-400">
                  100% Plan Adherence
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  No FOMO, moved SL, or revenge trades logged in this view.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {stats.sortedMistakes.map((m) => (
                  <div
                    key={m.key}
                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-500/15 font-mono text-xs font-bold text-rose-400">
                        {m.count}x
                      </span>
                      <span className="text-sm font-medium text-slate-200">
                        {m.label}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold ${
                        m.pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {formatINR(m.pnl)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Setup Grade / Psychology Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-white">
                Setup Grade &amp; Mindset Impact
              </h2>
              <p className="text-xs text-slate-400">
                Comparing P&amp;L across your 4 setup feel ratings
              </p>
            </div>

            <div className="space-y-2.5">
              {stats.gradeList.map((g) => {
                const wr =
                  g.count > 0 ? Math.round((g.wins / g.count) * 100) : 0;
                return (
                  <div
                    key={g.label}
                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${g.badge}`}
                      >
                        {g.label}
                      </span>
                      <div>
                        <p className="text-xs font-medium text-slate-300">
                          {g.count} {g.count === 1 ? "trade" : "trades"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Win rate: {wr}%
                        </p>
                      </div>
                    </div>

                    <p
                      className={`font-mono text-sm font-bold ${
                        g.pnl > 0
                          ? "text-emerald-400"
                          : g.pnl < 0
                          ? "text-rose-400"
                          : "text-slate-400"
                      }`}
                    >
                      {formatINR(g.pnl)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ROW 3: Strategy Leaderboard & Session / Direction Edge */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Playbook Strategy Leaderboard */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Playbook Strategy Performance
                </h2>
                <p className="text-xs text-slate-400">
                  Net return, win rate &amp; cumulative R by strategy
                </p>
              </div>
              <Link
                href="/strategy"
                className="text-xs font-medium text-emerald-400 hover:underline"
              >
                Strategies →
              </Link>
            </div>

            {stats.sortedStrategies.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No closed trades recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.sortedStrategies.map((s) => {
                  const wr =
                    s.trades > 0 ? Math.round((s.wins / s.trades) * 100) : 0;
                  return (
                    <div
                      key={s.name}
                      className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-200">
                            {s.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {s.trades} trades • {wr}% WR •{" "}
                            <span className="text-purple-400">
                              {s.totalR >= 0
                                ? `+${s.totalR.toFixed(1)}R`
                                : `${s.totalR.toFixed(1)}R`}
                            </span>
                          </p>
                        </div>
                        <p
                          className={`font-mono text-sm font-bold ${
                            s.pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {formatINR(s.pnl)}
                        </p>
                      </div>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                          style={{ width: `${wr}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Trading Session & Long/Short Edge */}
          <div className="space-y-6">
            {/* Session Performance Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="mb-3">
                <h2 className="text-base font-semibold text-white">
                  Session Edge (Asian / London / NY)
                </h2>
                <p className="text-xs text-slate-400">
                  Identify your highest-probability liquidity window
                </p>
              </div>

              {stats.sortedSessions.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  Tag a trading session when logging trades to unlock session
                  analytics.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {stats.sortedSessions.map((sess) => {
                    const wr =
                      sess.count > 0
                        ? Math.round((sess.wins / sess.count) * 100)
                        : 0;
                    return (
                      <div
                        key={sess.key}
                        className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3"
                      >
                        <p className="text-xs font-semibold text-slate-300">
                          {sess.label}
                        </p>
                        <p
                          className={`mt-1 font-mono text-sm font-bold ${
                            sess.pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {formatINR(sess.pnl)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {sess.count} trades • {wr}% WR
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Long vs Short Split Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h2 className="mb-3 text-base font-semibold text-white">
                Directional Bias (Long vs. Short)
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-emerald-400">
                      Long (Buy)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {stats.directionStats.long.count} trades
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 font-mono text-sm font-bold ${
                      stats.directionStats.long.pnl >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {formatINR(stats.directionStats.long.pnl)}
                  </p>
                </div>

                <div className="rounded-xl border border-rose-500/20 bg-rose-950/10 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-rose-400">
                      Short (Sell)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {stats.directionStats.short.count} trades
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 font-mono text-sm font-bold ${
                      stats.directionStats.short.pnl >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {formatINR(stats.directionStats.short.pnl)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ROW 4: Recent Trades Feed */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Recent Journal Entries
              </h2>
              <p className="text-xs text-slate-400">
                Latest setups ordered by entry time
              </p>
            </div>
            <Link
              href="/all-trades"
              className="text-xs font-medium text-cyan-400 hover:underline"
            >
              View All Trades →
            </Link>
          </div>

          {filteredTrades.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No trades logged yet for this account mode.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredTrades.slice(0, 6).map((t) => {
                const isOpen =
                  t.status === "open" || t.outcome === "running";
                const pnlVal = Number(t.net_pnl || 0);
                const actualMistakes = (t.mistakes || []).filter(
                  (m) => m !== "none"
                );

                return (
                  <div
                    key={t._id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">
                          {t.symbol}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            t.direction === "long"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {t.direction}
                        </span>
                        <span className="text-xs text-slate-400">
                          {t.lot_size} lots
                        </span>
                        {t.session && (
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                            {SESSION_LABELS[t.session] || t.session}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatDDMMYYYY(t.entry_time)} •{" "}
                        {formatTimeHHMM(t.entry_time)} •{" "}
                        <span className="text-slate-300">{t.strategyName}</span>
                      </p>
                      {actualMistakes.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {actualMistakes.map((m) => (
                            <span
                              key={m}
                              className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-300"
                            >
                              {MISTAKE_LABELS[m] || m}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:block sm:text-right">
                      <p
                        className={`font-mono text-sm font-bold ${
                          isOpen
                            ? "text-amber-400"
                            : pnlVal >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {isOpen ? "OPEN" : formatINR(pnlVal)}
                      </p>
                      <p className="text-[11px] capitalize text-slate-500">
                        {typeof t.r_multiple === "number" && !isOpen
                          ? `${t.r_multiple >= 0 ? "+" : ""}${t.r_multiple}R • `
                          : ""}
                        {t.setup_grade?.replace("-", " ")}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}