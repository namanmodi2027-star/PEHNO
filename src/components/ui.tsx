import Link from "next/link";
import type { Garment, MediaType } from "@/lib/types";

// Small shared building blocks so every page looks consistent.

export const btn =
  "inline-flex items-center justify-center rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100";
export const input =
  "w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-500";
export const label = "block text-sm font-medium text-zinc-700 mb-1";

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-zinc-600">{subtitle}</p>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-zinc-200 bg-white p-4 ${className}`}>{children}</div>;
}

// The disclosure label. Shown on every try-on result and post, can't be turned off.
export function VirtuallyStyledBadge() {
  return (
    <span className="rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
      ✨ Virtually styled · AI
    </span>
  );
}

export function MediaView({
  src,
  mediaType,
  isMock,
  garments = [],
}: {
  src: string;
  mediaType: MediaType;
  isMock?: boolean;
  garments?: Garment[];
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-zinc-900">
      {mediaType === "video" ? (
        <video src={src} controls playsInline loop className="w-full" />
      ) : (
        <img src={src} alt="Try-on result" className="w-full" />
      )}
      <div className="absolute left-3 top-3">
        <VirtuallyStyledBadge />
      </div>
      {/* For mock videos we draw the outfit on top, since the mock can't edit video. */}
      {mediaType === "video" && isMock && (
        <>
          <div className="absolute inset-x-0 top-12 bg-black/60 py-1.5 text-center text-xs font-bold text-yellow-300">
            MOCK VIDEO · real AI will dress you in these items
          </div>
          <div className="pointer-events-none absolute bottom-16 right-3 flex flex-col gap-2">
            {garments.slice(0, 4).map((g) => (
              <img
                key={g.garmentId}
                src={`/api/files/${g.imageKey}`}
                alt={g.name}
                className="h-16 w-16 rounded-lg border-2 border-white bg-white object-contain"
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function GarmentTile({ g, children }: { g: Garment; children?: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <img src={`/api/files/${g.imageKey}`} alt={g.name} className="aspect-square w-full bg-zinc-50 object-contain" />
      <div className="p-2">
        <p className="truncate text-sm font-semibold">{g.name}</p>
        <p className="truncate text-xs text-zinc-500">
          {g.brandName} · {g.category}
          {g.price ? ` · ₹${g.price}` : ""}
        </p>
        {g.isUnreleased && <p className="mt-1 text-xs font-semibold text-amber-600">Unreleased</p>}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ text, href, cta }: { text: string; href?: string; cta?: string }) {
  return (
    <Card className="text-center text-sm text-zinc-600">
      <p>{text}</p>
      {href && (
        <Link href={href} className={`${btn} mt-3`}>
          {cta}
        </Link>
      )}
    </Card>
  );
}
