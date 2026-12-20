import { Card, GarmentTile, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { POPULAR_BRANDS } from "@/lib/brands";
import { garmentsForCreator } from "@/lib/garments";
import { archiveWardrobeItem } from "../actions";
import { AddItemForm } from "./add-item-form";

export default async function WardrobePage() {
  const user = await requireUser("creator");
  const all = await garmentsForCreator(user.userId);
  const mine = all.filter((g) => g.ownerId === user.userId);
  const catalog = all.filter((g) => g.source === "brand_catalog");
  // Suggestions: brands you've used, then brands on Pehno, then popular brands.
  const brandSuggestions = [...new Set([...mine, ...catalog].map((g) => g.brandName).concat(POPULAR_BRANDS))];

  return (
    <div className="space-y-8">
      <PageTitle
        title="Wardrobe"
        subtitle="Add clothing from any brand: a clear product photo (plain background works best) plus the brand and link."
      />

      <Card>
        <AddItemForm brandSuggestions={brandSuggestions} />
      </Card>

      <section>
        <h2 className="mb-3 font-semibold">Your items ({mine.length})</h2>
        {mine.length === 0 ? (
          <p className="text-sm text-zinc-500">Nothing yet. Add your first item above.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {mine.map((g) => (
              <GarmentTile key={g.garmentId} g={g}>
                <form action={archiveWardrobeItem}>
                  <input type="hidden" name="garmentId" value={g.garmentId} />
                  <button className="mt-1 text-xs text-zinc-400 underline hover:text-red-600">Remove</button>
                </form>
              </GarmentTile>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-1 font-semibold">From brands on Pehno ({catalog.length})</h2>
        <p className="mb-3 text-xs text-zinc-500">
          Posts using these need the brand&apos;s approval before they go public.
        </p>
        {catalog.length === 0 ? (
          <p className="text-sm text-zinc-500">No brand catalogs yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {catalog.map((g) => (
              <GarmentTile key={g.garmentId} g={g} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
