import fs from "fs/promises";
import path from "path";
import { Pool } from "pg";

/**
 * Postgres document store — active when DATABASE_URL is configured.
 *
 * All site data (orders, admin, audit, notifications, settings, catalog…)
 * lives in one `store_documents` table (key → JSONB). One-time migration:
 * on first use with an empty table, existing ./data/*.json files are
 * imported so nothing is lost when the database is switched on.
 * Product media uses configured Supabase Storage or local fallback. Payment proofs use private Supabase Storage when configured, with local private storage as a development/legacy fallback.
 *
 * The pool lives on globalThis so hot-reloads and separately compiled
 * route modules share ONE connection pool (Supabase's pooler caps
 * concurrent sessions at 15).
 */

const globalStore = globalThis as unknown as {
  __dgPool?: Pool;
  __dgBooted?: boolean;
};

export function dbEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function getPool(): Pool {
  if (!globalStore.__dgPool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) throw new Error("DATABASE_URL is not set.");
    globalStore.__dgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 15_000,
    });
    globalStore.__dgPool.on("error", (err) =>
      console.error("Postgres pool error:", err),
    );
  }
  return globalStore.__dgPool;
}

async function ensureStore(client: Pool | { query: Pool["query"] }): Promise<void> {
  await client.query(`
    create table if not exists store_documents (
      key        text primary key,
      data       jsonb not null,
      updated_at timestamptz not null default now()
    )
  `);
}

/** Import ./data/*.json into an empty database (one-time, first request). */
async function importLocalFiles(): Promise<void> {
  const dataDir = path.join(process.cwd(), "data");
  let entries: string[] = [];
  try {
    entries = await fs.readdir(dataDir);
  } catch {
    return;
  }
  const jsonFiles = entries.filter((f) => f.endsWith(".json"));
  if (jsonFiles.length === 0) return;

  const pool = getPool();
  const count = await pool.query("select count(*)::int as n from store_documents");
  if ((count.rows[0]?.n ?? 0) > 0) return;

  for (const file of jsonFiles) {
    try {
      const raw = await fs.readFile(path.join(dataDir, file), "utf8");
      const value = JSON.parse(raw);
      await pool.query(
        `insert into store_documents (key, data) values ($1, $2::jsonb)
         on conflict (key) do nothing`,
        [file, JSON.stringify(value)],
      );
      console.log(`[db] imported ${file}`);
    } catch (err) {
      console.error(`[db] could not import ${file}:`, err);
    }
  }
}

async function boot(): Promise<void> {
  if (globalStore.__dgBooted) return;
  const pool = getPool();
  await ensureStore(pool);
  await importLocalFiles();
  globalStore.__dgBooted = true;
}

export async function getDocument<T>(key: string, fallback: T): Promise<T> {
  await boot();
  const res = await getPool().query(
    "select data from store_documents where key = $1",
    [key],
  );
  if (res.rows.length === 0) return fallback;
  return res.rows[0].data as T;
}

export async function putDocument(key: string, value: unknown): Promise<void> {
  await boot();
  await getPool().query(
    `insert into store_documents (key, data, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (key)
     do update set data = excluded.data, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

/** Atomic read-modify-write with a row lock — no lost updates. */
export async function updateDocument<T>(
  key: string,
  fallback: T,
  mutate: (current: T) => T | Promise<T>,
): Promise<T> {
  await boot();
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [key]);
    const sel = await client.query(
      "select data from store_documents where key = $1 for update",
      [key],
    );
    const current: T =
      sel.rows.length === 0 ? fallback : (sel.rows[0].data as T);
    const next = await mutate(current);
    await client.query(
      `insert into store_documents (key, data, updated_at)
       values ($1, $2::jsonb, now())
       on conflict (key)
       do update set data = excluded.data, updated_at = now()`,
      [key, JSON.stringify(next)],
    );
    await client.query("commit");
    return next;
  } catch (err) {
    await client.query("rollback").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function updateDocuments(
  keys: string[],
  fallbacks: Record<string, unknown>,
  mutate: (
    current: Record<string, unknown>,
  ) => Record<string, unknown> | Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  await boot();
  const sortedKeys = [...new Set(keys)].sort();
  const client = await getPool().connect();
  try {
    await client.query("begin");
    for (const key of sortedKeys) {
      await client.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [key]);
    }
    const selected = await client.query(
      "select key, data from store_documents where key = any($1::text[]) order by key for update",
      [sortedKeys],
    );
    const current: Record<string, unknown> = { ...fallbacks };
    for (const row of selected.rows) current[row.key] = row.data;
    const next = await mutate(current);
    for (const key of sortedKeys) {
      if (JSON.stringify(current[key]) === JSON.stringify(next[key])) continue;
      await client.query(
        `insert into store_documents (key, data, updated_at)
         values ($1, $2::jsonb, now())
         on conflict (key)
         do update set data = excluded.data, updated_at = now()`,
        [key, JSON.stringify(next[key])],
      );
    }
    await client.query("commit");
    return next;
  } catch (err) {
    await client.query("rollback").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
