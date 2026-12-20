"use client";

import { useActionState, useEffect, useState } from "react";
import { btn, Card, input, label } from "@/components/ui";
import type { Garment } from "@/lib/types";
import { createTryOn } from "../actions";

const MAX_ITEMS = 4;

export function StudioForm({ garments }: { garments: Garment[] }) {
  const [state, action, pending] = useActionState(createTryOn, {});
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<{ url: string; isVideo: boolean } | null>(null);

  // Free the temporary preview URL when it changes.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < MAX_ITEMS ? [...s, id] : s));

  const brands = [...new Set(garments.filter((g) => selected.includes(g.garmentId)).map((g) => g.brandName))];

  return (
    <form action={action} className="space-y-6">
      <Card>
        <h2 className="mb-2 font-semibold">1. You</h2>
        <label className={label} htmlFor="media">
          Photo (JPG/PNG, max 10 MB) or video (MP4/MOV, max 50 MB, keep it under ~15 s)
        </label>
        <input
          id="media"
          name="media"
          type="file"
          required
          accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
          className={input}
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? { url: URL.createObjectURL(f), isVideo: f.type.startsWith("video/") } : null);
          }}
        />
        <p className="mt-2 text-xs text-zinc-500">
          Tip: stand straight, full body in frame, good light, fitted clothes.
        </p>
        {preview && (
          <div className="mt-3 max-w-[200px] overflow-hidden rounded-xl bg-zinc-100">
            {preview.isVideo ? (
              <video src={preview.url} muted playsInline autoPlay loop className="w-full" />
            ) : (
              <img src={preview.url} alt="Your upload" className="w-full" />
            )}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 font-semibold">2. Outfit</h2>
        <p className="mb-3 text-xs text-zinc-500">
          Pick up to {MAX_ITEMS} items · {selected.length} selected
          {brands.length > 0 && ` · ${brands.join(" + ")}`}
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {garments.map((g) => {
            const on = selected.includes(g.garmentId);
            return (
              <button
                type="button"
                key={g.garmentId}
                onClick={() => toggle(g.garmentId)}
                className={`overflow-hidden rounded-xl border-2 text-left ${on ? "border-rose-600" : "border-transparent"}`}
              >
                <img src={`/api/files/${g.imageKey}`} alt={g.name} className="aspect-square w-full bg-white object-contain" />
                <p className="truncate px-1 pt-1 text-xs font-semibold">{g.name}</p>
                <p className="truncate px-1 pb-1 text-[11px] text-zinc-500">{g.brandName}</p>
              </button>
            );
          })}
        </div>
        {selected.map((id) => (
          <input key={id} type="hidden" name="garmentIds" value={id} />
        ))}
      </Card>

      <div className="flex items-center gap-3">
        <button className={btn} disabled={pending || selected.length === 0}>
          {pending ? "Generating your look…" : "3. Generate"}
        </button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </div>
    </form>
  );
}
