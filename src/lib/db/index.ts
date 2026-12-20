import "server-only";
import { connection } from "next/server";
import type { Tables } from "@/lib/types";
import { localDb } from "./local";

// The database "adapter" interface. The app only ever talks to this.
// Today: a JSON file (local.ts). Later: DynamoDB (dynamo.ts) with the same methods.
export interface Db {
  get<T extends keyof Tables>(table: T, id: string): Promise<Tables[T] | undefined>;
  put<T extends keyof Tables>(table: T, item: Tables[T]): Promise<void>;
  // Find all records where `field` equals `value` (a DynamoDB index query later).
  findBy<T extends keyof Tables, F extends keyof Tables[T]>(
    table: T,
    field: F,
    value: Tables[T][F],
  ): Promise<Tables[T][]>;
}

function pickDb(): Db {
  const backend = process.env.DATA_BACKEND ?? "local";
  if (backend === "local") return localDb;
  throw new Error(`DATA_BACKEND="${backend}" is not built yet. Use "local".`);
}

const impl = pickDb();

// Wrap every read with connection() so Next.js never caches database results.
export const db: Db = {
  async get(table, id) {
    await connection();
    return impl.get(table, id);
  },
  async put(table, item) {
    return impl.put(table, item);
  },
  async findBy(table, field, value) {
    await connection();
    return impl.findBy(table, field, value);
  },
};
