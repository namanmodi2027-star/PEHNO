import "server-only";
import { db } from "@/lib/db";
import { newId, now } from "@/lib/ids";
import type { AnalyticsEvent, EventType, Garment } from "@/lib/types";

const STAT_FOR: Partial<Record<EventType, keyof Garment["stats"]>> = {
  post_view: "views",
  tryon_completed: "tryOns",
  link_click: "clicks",
};

// Saves the raw event AND bumps the counter on each garment, so the brand
// dashboard can show totals with one cheap read.
export async function track(
  type: EventType,
  details: Omit<AnalyticsEvent, "eventId" | "type" | "createdAt"> & { garmentIds?: string[] },
) {
  const { garmentIds = details.garmentId ? [details.garmentId] : [], ...rest } = details;
  const stat = STAT_FOR[type];
  for (const garmentId of garmentIds) {
    const g = await db.get("garments", garmentId);
    await db.put("events", { eventId: newId(), type, ...rest, garmentId, brandId: g?.brandId, createdAt: now() });
    if (g && stat) await db.put("garments", { ...g, stats: { ...g.stats, [stat]: g.stats[stat] + 1 } });
  }
}
