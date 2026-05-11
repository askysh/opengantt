import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";

const COUNTER_KEY = "opengantt:workos:user_count";
const FALLBACK_FILE = path.join(process.cwd(), ".data", "usage.json");

function kvEnabled(): boolean {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function getKv() {
  const mod = await import("@vercel/kv");
  return mod.kv;
}

async function readFileCounter(): Promise<number> {
  try {
    const raw = await fs.readFile(FALLBACK_FILE, "utf8");
    const parsed = JSON.parse(raw) as { count?: number };
    return typeof parsed.count === "number" ? parsed.count : 0;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw err;
  }
}

async function writeFileCounter(count: number): Promise<void> {
  await fs.mkdir(path.dirname(FALLBACK_FILE), { recursive: true });
  await fs.writeFile(FALLBACK_FILE, JSON.stringify({ count, updatedAt: new Date().toISOString() }, null, 2));
}

export function softCap(): number {
  const raw = process.env.WORKOS_MAU_SOFT_CAP;
  const n = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : 950_000;
}

export async function getCount(): Promise<number> {
  if (kvEnabled()) {
    const kv = await getKv();
    const value = await kv.get<number>(COUNTER_KEY);
    return value ?? 0;
  }
  return readFileCounter();
}

export async function increment(delta = 1): Promise<number> {
  if (kvEnabled()) {
    const kv = await getKv();
    const next = await kv.incrby(COUNTER_KEY, delta);
    return next;
  }
  const next = (await readFileCounter()) + delta;
  await writeFileCounter(Math.max(0, next));
  return Math.max(0, next);
}

export async function decrement(): Promise<number> {
  return increment(-1);
}

export async function isFull(): Promise<boolean> {
  const [count, cap] = [await getCount(), softCap()];
  return count >= cap;
}

export async function snapshot(): Promise<{ count: number; cap: number; full: boolean }> {
  const [count, cap] = [await getCount(), softCap()];
  return { count, cap, full: count >= cap };
}
