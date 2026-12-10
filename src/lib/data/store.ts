import "server-only";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { createSeed, type Db } from "./seed";
import { applyExpiry } from "@/lib/domain/verification";

/**
 * Demo data store. Runs when Supabase is not configured, so the whole platform
 * works locally with zero setup. State lives in memory (kept across hot reloads)
 * and is mirrored to `.data/demo-db.json` so a dev-server restart keeps it.
 *
 * Production uses Supabase — see /supabase/migrations for the schema and RLS.
 */

const FILE = path.join(process.cwd(), ".data", "demo-db.json");
const g = globalThis as unknown as { __ataDb?: Db; __ataBus?: EventEmitter; __ataSaveTimer?: NodeJS.Timeout; __ataExpiryAt?: number };

function load(): Db {
  if (process.env.ATA_DEMO_PERSIST !== "false") {
    try {
      if (fs.existsSync(FILE)) return JSON.parse(fs.readFileSync(FILE, "utf8")) as Db;
    } catch {
      /* fall through to a fresh seed */
    }
  }
  return createSeed();
}

export function db(): Db {
  if (!g.__ataDb) g.__ataDb = load();
  // Expired documents pause badges automatically: checked at most once a minute
  if (Date.now() - (g.__ataExpiryAt ?? 0) > 60_000) {
    g.__ataExpiryAt = Date.now();
    if (applyExpiry(g.__ataDb.companies, g.__ataDb.documents)) persist();
  }
  return g.__ataDb;
}

export function persist() {
  if (process.env.ATA_DEMO_PERSIST === "false") return;
  clearTimeout(g.__ataSaveTimer);
  g.__ataSaveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify(g.__ataDb));
    } catch {
      /* read-only filesystem (e.g. serverless) — memory only */
    }
  }, 150);
}

export function resetDb() {
  g.__ataDb = createSeed();
  g.__ataExpiryAt = 0;
  persist();
}

/** In-process pub/sub used for real-time chat (SSE) in demo mode. Supabase Realtime replaces it in production. */
export function bus(): EventEmitter {
  if (!g.__ataBus) {
    g.__ataBus = new EventEmitter();
    g.__ataBus.setMaxListeners(500);
  }
  return g.__ataBus;
}

export const id = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
export const nowIso = () => new Date().toISOString();
