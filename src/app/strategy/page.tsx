// src/app/strategy/page.tsx
import { client } from "@/src/sanity/lib/client";
import StrategyClient, { StrategyItem } from "./StrategyClient";

export const dynamic = "force-dynamic";

const STRATEGIES_QUERY = `*[_type == "strategy"] | order(coalesce(created_at, _createdAt) desc) {
  _id,
  "strategy_id": coalesce(strategy_id.current, strategy_id, ""),
  "strategy_name": coalesce(strategy_name, "Untitled Strategy"),
  "description": coalesce(description, ""),
  "status": lower(coalesce(status, "active")),
  "created_at": coalesce(created_at, _createdAt),
  "tradeCount": count(*[_type == "saved-trade" && references(^._id)])
}`;

export default async function StrategyPage() {
  const strategies = await client.fetch<StrategyItem[]>(
    STRATEGIES_QUERY,
    {},
    {
      cache: "no-store",
      ...(process.env.SANITY_API_TOKEN
        ? { token: process.env.SANITY_API_TOKEN }
        : {}),
    }
  );

  return <StrategyClient initialStrategies={strategies || []} />;
}