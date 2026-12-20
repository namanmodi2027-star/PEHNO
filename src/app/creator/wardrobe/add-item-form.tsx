"use client";

import { useActionState, useEffect, useRef } from "react";
import { btn, input, label } from "@/components/ui";
import { CATEGORIES } from "@/lib/types";
import { addWardrobeItem } from "../actions";

export function AddItemForm({ brandSuggestions }: { brandSuggestions: string[] }) {
  const [state, action, pending] = useActionState(addWardrobeItem, {});
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the form after a successful add so the next item can be entered.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Add a clothing item</h2>
      <div>
        <label className={label} htmlFor="item">Item name *</label>
        <input id="item" name="item" required autoComplete="off" placeholder="Indigo block-print kurta" className={input} />
      </div>
      <div>
        <label className={label} htmlFor="brand">Brand *</label>
        {/* list= shows our brand suggestions as you type; autoComplete="off" stops Safari's contact AutoFill */}
        <input id="brand" name="brand" required autoComplete="off" list="brand-suggestions" placeholder="Start typing… e.g. H&M" className={input} />
        <datalist id="brand-suggestions">
          {brandSuggestions.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </div>
      <div>
        <label className={label} htmlFor="category">Category *</label>
        <select id="category" name="category" required defaultValue="" className={input}>
          <option value="" disabled>Choose…</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="capitalize">{c}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="price">Price (₹, optional)</label>
        <input id="price" name="price" type="number" min="0" placeholder="1899" className={input} />
      </div>
      <div className="sm:col-span-2">
        <label className={label} htmlFor="productUrl">Product link (optional)</label>
        <input id="productUrl" name="productUrl" type="url" autoComplete="off" placeholder="https://…" className={input} />
      </div>
      <div className="sm:col-span-2">
        <label className={label} htmlFor="image">Product photo * (JPG/PNG/WebP, max 10 MB)</label>
        <input id="image" name="image" type="file" required accept="image/jpeg,image/png,image/webp" className={input} />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className={btn} disabled={pending}>{pending ? "Adding…" : "Add to wardrobe"}</button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.ok && <p className="text-sm text-green-700">{state.ok}</p>}
      </div>
    </form>
  );
}
