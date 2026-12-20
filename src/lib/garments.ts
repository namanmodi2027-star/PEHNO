import "server-only";
import { db } from "@/lib/db";
import type { Garment } from "@/lib/types";

// Everything a creator can dress in: their own wardrobe + all brand catalog items.
export async function garmentsForCreator(userId: string): Promise<Garment[]> {
  const [mine, catalog] = await Promise.all([
    db.findBy("garments", "ownerId", userId),
    db.findBy("garments", "source", "brand_catalog"),
  ]);
  return [...mine, ...catalog].filter((g) => g.status === "active");
}

export async function getGarments(ids: string[]): Promise<Garment[]> {
  const rows = await Promise.all(ids.map((id) => db.get("garments", id)));
  return rows.filter((g): g is Garment => !!g);
}
