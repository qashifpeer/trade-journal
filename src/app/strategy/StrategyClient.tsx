// src/app/strategy/StrategyClient.tsx
"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createStrategyAction,
  updateStrategyAction,
  deleteStrategyAction,
} from "./actions";

export interface StrategyItem {
  _id: string;
  strategy_id: string;
  strategy_name: string;
  description: string;
  status: string;
  created_at: string;
  tradeCount: number;
}

interface StrategyClientProps {
  initialStrategies: StrategyItem[];
}

export default function StrategyClient({
  initialStrategies,
}: StrategyClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Top toast banner state
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Filter state
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Selected strategy for editing (null = modal closed)
  const [editingStrategy, setEditingStrategy] = useState<StrategyItem | null>(
    null
  );

  // Edit form fields
  const [editIdCode, setEditIdCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStatus, setEditStatus] = useState("active");

  // Create modal state
  const [isCreating, setIsCreating] = useState(false);
  const [newIdCode, setNewIdCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newStatus, setNewStatus] = useState("active");

  const showBanner = (type: "success" | "error", text: string) => {
    setBanner({ type, text });
    setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  // Open edit modal when clicking a strategy card
  const handleSelectStrategy = (strategy: StrategyItem) => {
    setEditingStrategy(strategy);
    setEditIdCode(strategy.strategy_id);
    setEditName(strategy.strategy_name);
    setEditDescription(strategy.description);
    setEditStatus(strategy.status || "active");
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStrategy) return;

    startTransition(async () => {
      const res = await updateStrategyAction(editingStrategy._id, {
        strategy_id: editIdCode,
        strategy_name: editName,
        description: editDescription,
        status: editStatus,
      });

      if (res.success) {
        setEditingStrategy(null);
        showBanner("success", res.message);
        router.refresh();
      } else {
        showBanner("error", res.message);
      }
    });
  };

  const handleDelete = () => {
    if (!editingStrategy) return;
    if (
      !window.confirm(
        `Delete "${editingStrategy.strategy_name}"? This cannot be undone.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteStrategyAction(editingStrategy._id);
      if (res.success) {
        setEditingStrategy(null);
        showBanner("success", res.message);
        router.refresh();
      } else {
        showBanner("error", res.message);
      }
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createStrategyAction({
        strategy_id: newIdCode,
        strategy_name: newName,
        description: newDescription,
        status: newStatus,
      });

      if (res.success) {
        setIsCreating(false);
        setNewIdCode("");
        setNewName("");
        setNewDescription("");
        setNewStatus("active");
        showBanner("success", res.message);
        router.refresh();
      } else {
        showBanner("error", res.message);
      }
    });
  };

  const visibleStrategies =
    statusFilter === "all"
      ? initialStrategies
      : initialStrategies.filter((s) => s.status === statusFilter);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
      case "paused":
        return "border-amber-500/40 bg-amber-500/15 text-amber-300";
      default:
        return "border-slate-700 bg-slate-800 text-slate-400";
    }
  };

  return (
    <div className="min-h-screen bg-[#080b11] text-slate-100 pb-20">
      {/* Top Status Notification Banner */}
      {banner && (
        <div
          className={`fixed top-3 left-1/2 z-50 -translate-x-1/2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl backdrop-blur-md ${
            banner.type === "success"
              ? "border-emerald-400/50 bg-emerald-950/90 text-emerald-200"
              : "border-rose-400/50 bg-rose-950/90 text-rose-200"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#080b11]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="text-xs font-medium text-slate-400 hover:text-cyan-400"
              >
                ← Dashboard
              </Link>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-white">
              Trading Playbooks &amp; Strategies
            </h1>
            <p className="text-xs text-slate-400">
              Tap any strategy card to edit rules, status, or description
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.35)] transition hover:bg-cyan-300 cursor-pointer"
          >
            + New Strategy
          </button>
        </div>

        {/* Status Filter Pills */}
        <div className="mx-auto flex max-w-5xl gap-2 border-t border-slate-900 px-4 py-2.5 overflow-x-auto">
          {(["all", "active", "paused", "archived"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition cursor-pointer ${
                statusFilter === tab
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {/* Strategy List Grid */}
      <main className="mx-auto max-w-5xl px-4 pt-6">
        {visibleStrategies.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
            <p className="text-sm font-medium text-slate-300">
              No strategies found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Create a playbook strategy to link your setups in /save-trade.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {visibleStrategies.map((strategy) => (
              <div
                key={strategy._id}
                onClick={() => handleSelectStrategy(strategy)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleSelectStrategy(strategy);
                  }
                }}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left transition hover:border-cyan-400/50 hover:bg-slate-900 hover:shadow-[0_0_25px_rgba(34,211,238,0.1)] cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      {strategy.strategy_id && (
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                          {strategy.strategy_id}
                        </span>
                      )}
                      <h2 className="mt-0.5 text-base font-bold text-white group-hover:text-cyan-300 transition">
                        {strategy.strategy_name}
                      </h2>
                    </div>

                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase ${getStatusBadge(
                        strategy.status
                      )}`}
                    >
                      {strategy.status}
                    </span>
                  </div>

                  <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-slate-400">
                    {strategy.description || "No setup rules or description added."}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-500">
                  <span>{strategy.tradeCount} logged trades</span>
                  <span className="font-medium text-cyan-400 opacity-80 group-hover:opacity-100">
                    Click to Edit →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* EDIT STRATEGY MODAL */}
      {editingStrategy && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setEditingStrategy(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Edit Strategy</h2>
                <p className="text-xs text-slate-400">
                  Update playbook details and save changes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStrategy(null)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Strategy ID
                  </label>
                  <input
                    type="text"
                    value={editIdCode}
                    onChange={(e) => setEditIdCode(e.target.value)}
                    placeholder="e.g. XAU-01"
                    className="w-full rounded-xl border border-slate-800 bg-[#080b11] px-3 py-2.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Strategy Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="e.g. London Session VWAP Pullback"
                    className="w-full rounded-xl border border-slate-800 bg-[#080b11] px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["active", "paused", "archived"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditStatus(st)}
                      className={`rounded-xl border py-2 text-xs font-semibold capitalize transition cursor-pointer ${
                        editStatus === st
                          ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
                          : "border-slate-800 bg-[#080b11] text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Setup Rules &amp; Description
                </label>
                <textarea
                  rows={4}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Entry triggers, confirmation timeframe, invalidation rules..."
                  className="w-full rounded-xl border border-slate-800 bg-[#080b11] px-3 py-2.5 text-xs leading-relaxed text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleDelete}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                >
                  Delete
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingStrategy(null)}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                  >
                    {isPending ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE NEW STRATEGY MODAL */}
      {isCreating && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setIsCreating(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">New Strategy</h2>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Strategy ID
                  </label>
                  <input
                    type="text"
                    value={newIdCode}
                    onChange={(e) => setNewIdCode(e.target.value)}
                    placeholder="e.g. XAU-02"
                    className="w-full rounded-xl border border-slate-800 bg-[#080b11] px-3 py-2.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Strategy Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. NY Open Liquidity Sweep"
                    className="w-full rounded-xl border border-slate-800 bg-[#080b11] px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Initial Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["active", "paused", "archived"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNewStatus(st)}
                      className={`rounded-xl border py-2 text-xs font-semibold capitalize transition cursor-pointer ${
                        newStatus === st
                          ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
                          : "border-slate-800 bg-[#080b11] text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Setup Rules &amp; Description
                </label>
                <textarea
                  rows={4}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Define confluence rules, ATR stop rules, and target RR..."
                  className="w-full rounded-xl border border-slate-800 bg-[#080b11] px-3 py-2.5 text-xs leading-relaxed text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.35)] transition hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? "Creating..." : "Create Strategy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}