// ===========================
// Neon Realtime Integration (Simplified)
// ===========================
// Provides realtime connection status and optional polling fallback.
// Full realtime subscriptions require backend sealed-query endpoint.
// For now, uses optimized polling when realtime credentials are available.

"use client";

import type { InventoryItem, Customer, RentalOrder, LossLogEntry } from "@/types";
import { commit, getState } from "@/store";

let pollingInterval: ReturnType<typeof setInterval> | null = null;
let realtimeConnected = false;
let realtimeConfig: { url: string; secret: string } | null = null;

/**
 * Initialize realtime connection.
 * If NEON_REALTIME_URL and NEON_REALTIME_SECRET are set, enables optimized polling.
 * Full realtime subscriptions (WebSocket) require backend sealed-query endpoint.
 */
export async function initRealtime(): Promise<void> {
  if (typeof window === "undefined") return;

  const url = process.env.NEXT_PUBLIC_NEON_REALTIME_URL;
  const secret = process.env.NEXT_PUBLIC_NEON_REALTIME_SECRET;

  if (!url || !secret) {
    console.log("[Realtime] Credentials not configured — using standard refresh");
    realtimeConnected = false;
    return;
  }

  realtimeConfig = { url, secret };
  realtimeConnected = true;
  console.log("[Realtime] Configured — enabling fast polling (2s interval)");

  // Start fast polling as realtime fallback
  startFastPolling();
}

/**
 * Get current realtime connection status.
 */
export function getRealtimeStatus(): "connected" | "connecting" | "disconnected" | "configured" {
  if (!realtimeConfig) return "disconnected";
  return realtimeConnected ? "connected" : "connecting";
}

/**
 * Start fast polling (2s interval) when realtime is configured.
 * This provides near-realtime updates without WebSocket complexity.
 */
function startFastPolling(): void {
  if (pollingInterval) return;

  const poll = async () => {
    try {
      const [inventoryRes, customersRes, ordersRes, lossLogRes] = await Promise.all([
        fetch("/api/inventory", { cache: "no-store" }),
        fetch("/api/customers", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/loss-log", { cache: "no-store" }),
      ]);

      if (!inventoryRes.ok || !customersRes.ok || !ordersRes.ok || !lossLogRes.ok) {
        console.warn("[Realtime] Poll failed with non-OK status");
        return;
      }

      const [inventory, customers, orders, lossLog] = await Promise.all([
        inventoryRes.json(),
        customersRes.json(),
        ordersRes.json(),
        lossLogRes.json(),
      ]);

      const state = getState();
      let changed = false;

      // Check if data actually changed before committing
      if (JSON.stringify(inventory) !== JSON.stringify(state.inventory)) {
        changed = true;
      }
      if (JSON.stringify(customers) !== JSON.stringify(state.customers)) {
        changed = true;
      }
      if (JSON.stringify(orders) !== JSON.stringify(state.orders)) {
        changed = true;
      }
      if (JSON.stringify(lossLog) !== JSON.stringify(state.lossLog)) {
        changed = true;
      }

      if (changed) {
        commit({ inventory, customers, orders, lossLog });
        console.log("[Realtime] State updated from poll");
      }
    } catch (err) {
      console.error("[Realtime] Poll error:", err);
    }
  };

  // Initial poll
  poll();

  // Poll every 2 seconds for near-realtime feel
  pollingInterval = setInterval(poll, 2000);
}

/**
 * Stop polling and cleanup.
 */
export function disconnectRealtime(): void {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
  realtimeConnected = false;
  realtimeConfig = null;
}