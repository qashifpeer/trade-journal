// src/app/page.tsx
import { client } from "@/src/sanity/lib/client";
import DashboardClient, { TradeRecord, StrategyRecord } from "./DashboardClient";

export const dynamic = "force-dynamic";

const DASHBOARD_QUERY = `{
  "trades": *[_type == "saved-trade"] | order(coalesce(entry_time, _createdAt) desc) {
    _id,
    "account_type": lower(coalesce(account_type, "real")),
    symbol,
    "direction": lower(coalesce(direction, "long")),
    session,
    "status": lower(coalesce(status, "closed")),
    "entry_time": coalesce(entry_time, _createdAt),
    exit_time,
    "risk_taken": coalesce(risk_taken, stop_loss, 0),
    "target": coalesce(target, take_profit, 0),
    "lot_size": coalesce(lot_size, 0),
    "net_pnl": coalesce(net_pnl, 0),
    r_multiple,
    "outcome": lower(coalesce(outcome, "")),
    "setup_grade": lower(coalesce(setup_grade, "satisfying")),
    "mistakes": coalesce(mistakes, []),
    notes,
    "strategyName": coalesce(strategy->strategy_name, "Unassigned"),
    "strategyId": coalesce(strategy->_id, "")
  },
  "strategies": *[_type == "strategy"] {
    _id,
    "strategy_id": coalesce(strategy_id.current, strategy_id, ""),
    strategy_name,
    status
  }
}`;

export default async function HomeDashboardPage() {
  const data = await client.fetch<{
    trades: TradeRecord[];
    strategies: StrategyRecord[];
  }>(
    DASHBOARD_QUERY,
    {},
    {
      cache: "no-store",
      // Include token in case dataset is private or has draft documents
      ...(process.env.SANITY_API_TOKEN
        ? { token: process.env.SANITY_API_TOKEN }
        : {}),
    }
  );

  return (
    <DashboardClient
      initialTrades={data?.trades || []}
      strategies={data?.strategies || []}
    />
  );
}