import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import * as schema from "./schema";

let cachedSql: Sql | null = null;
let cachedDb: PostgresJsDatabase<typeof schema> | null = null;

function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Start Postgres with `docker compose up -d postgres` and configure apps/web/.env.local."
    );
  }
  return url;
}

export function getDb(): PostgresJsDatabase<typeof schema> {
  if (cachedDb) return cachedDb;
  cachedSql = postgres(databaseUrl(), { max: 10, prepare: false });
  cachedDb = drizzle(cachedSql, { schema });
  return cachedDb;
}

export async function closeDb(): Promise<void> {
  if (cachedSql) {
    await cachedSql.end();
    cachedSql = null;
    cachedDb = null;
  }
}
