import "server-only";
import type { Garment, MediaType } from "@/lib/types";
import { mockProvider } from "./mock";

// The ONE place the app talks to a try-on AI. Any provider (mock, or a paid
// API later) just has to implement this interface. Swap it with TRYON_PROVIDER.

export interface TryOnInput {
  mediaType: MediaType;
  personMediaKey: string; // uploaded photo (image) or clip (video)
  garments: Garment[]; // one or more items, can be from different brands
}

export interface TryOnResult {
  resultMediaKey: string;
  costUsd: number; // what this generation cost us — track it from day one
  isMock: boolean;
}

export interface TryOnProvider {
  name: string;
  supports: MediaType[];
  generate(input: TryOnInput): Promise<TryOnResult>;
}

export function getProvider(): TryOnProvider {
  const name = process.env.TRYON_PROVIDER ?? "mock";
  if (name === "mock") return mockProvider;
  throw new Error(`TRYON_PROVIDER="${name}" is not built yet. Use "mock".`);
}
