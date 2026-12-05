// src/app/strategy/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { writeClient } from "@/src/sanity/lib/client";

export interface ActionResponse {
  success: boolean;
  message: string;
}

function formatSlug(rawId: string, fallbackName: string): string {
  const cleanedId = rawId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/(^-|-$)/g, "");

  if (cleanedId) return cleanedId;

  const cleanedName = fallbackName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  return cleanedName || `strat-${Date.now().toString().slice(-4)}`;
}

export async function createStrategyAction(formData: {
  strategy_id: string;
  strategy_name: string;
  description: string;
  status: string;
}): Promise<ActionResponse> {
  try {
    if (!formData.strategy_name.trim()) {
      return { success: false, message: "Strategy name is required." };
    }

    const slugCurrent = formatSlug(
      formData.strategy_id,
      formData.strategy_name
    );

    await writeClient.create({
      _type: "strategy",
      strategy_id: {
        _type: "slug",
        current: slugCurrent,
      },
      strategy_name: formData.strategy_name.trim(),
      description: formData.description.trim(),
      status: formData.status || "active",
      created_at: new Date().toISOString(),
    });

    revalidatePath("/strategy");
    revalidatePath("/");
    revalidatePath("/save-trade");

    return { success: true, message: "Strategy created successfully." };
  } catch (error) {
    console.error("Create strategy error:", error);
    return { success: false, message: "Failed to create strategy." };
  }
}

export async function updateStrategyAction(
  id: string,
  updates: {
    strategy_id: string;
    strategy_name: string;
    description: string;
    status: string;
  }
): Promise<ActionResponse> {
  try {
    if (!id) {
      return { success: false, message: "Invalid strategy ID." };
    }
    if (!updates.strategy_name.trim()) {
      return { success: false, message: "Strategy name cannot be empty." };
    }

    const slugCurrent = formatSlug(updates.strategy_id, updates.strategy_name);

    await writeClient
      .patch(id)
      .set({
        strategy_id: {
          _type: "slug",
          current: slugCurrent,
        },
        strategy_name: updates.strategy_name.trim(),
        description: updates.description.trim(),
        status: updates.status,
      })
      .commit();

    revalidatePath("/strategy");
    revalidatePath("/");
    revalidatePath("/save-trade");
    revalidatePath("/all-trades");

    return { success: true, message: "Strategy updated." };
  } catch (error) {
    console.error("Update strategy error:", error);
    return { success: false, message: "Failed to update strategy." };
  }
}

export async function deleteStrategyAction(id: string): Promise<ActionResponse> {
  try {
    if (!id) return { success: false, message: "Missing strategy ID." };

    await writeClient.delete(id);

    revalidatePath("/strategy");
    revalidatePath("/");

    return { success: true, message: "Strategy deleted." };
  } catch (error) {
    console.error("Delete strategy error:", error);
    return {
      success: false,
      message: "Cannot delete strategy (it may be linked to existing trades).",
    };
  }
}