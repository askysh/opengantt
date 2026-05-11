import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";

const url = process.env.DATABASE_URL ?? "postgres://opengantt:opengantt@localhost:5432/opengantt";

const sql = postgres(url, { max: 1, prepare: false });
const db = drizzle(sql);

console.log("[migrate] applying migrations against", url.replace(/:[^:@]*@/, ":***@"));
await migrate(db, { migrationsFolder: new URL("../migrations", import.meta.url).pathname });
console.log("[migrate] done");
await sql.end();
