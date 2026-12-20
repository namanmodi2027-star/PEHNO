import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { ID_FIELD, type Tables } from "@/lib/types";
import type { Db } from "./index";

// Local dev database: one JSON file at .data/db.json. Free, zero setup.
// Fine for one developer; not for production (that's what DynamoDB is for).

const DB_FILE = path.join(process.cwd(), ".data", "db.json");

type Data = { [K in keyof Tables]: Record<string, Tables[K]> };

const empty = (): Data => ({
  users: {},
  garments: {},
  tryOnJobs: {},
  posts: {},
  approvals: {},
  events: {},
});

async function load(): Promise<Data> {
  try {
    return { ...empty(), ...JSON.parse(await fs.readFile(DB_FILE, "utf8")) };
  } catch {
    return empty();
  }
}

// Writes are chained one after another so two requests can't clobber the file.
let queue: Promise<unknown> = Promise.resolve();

async function save(data: Data) {
  await fs.mkdir(path.dirname(DB_FILE), { recursive: true });
  const tmp = DB_FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, DB_FILE);
}

export const localDb: Db = {
  async get(table, id) {
    const data = await load();
    return data[table][id];
  },
  async put(table, item) {
    const run = queue.then(async () => {
      const data = await load();
      const id = item[ID_FIELD[table] as keyof typeof item] as string;
      (data[table] as Record<string, typeof item>)[id] = item;
      await save(data);
    });
    queue = run.catch(() => {});
    return run;
  },
  async findBy(table, field, value) {
    const data = await load();
    return Object.values(data[table])
      .filter((row) => row[field] === value)
      .sort((a, b) =>
        String((b as { createdAt?: string }).createdAt).localeCompare(
          String((a as { createdAt?: string }).createdAt),
        ),
      );
  },
};
