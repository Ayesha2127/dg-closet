import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Runs before every test file:
 *  - force the JSON storage mode so tests can NEVER touch Supabase;
 *  - move into a throwaway working directory so ./data reads and writes
 *    (seeded catalog, fixture orders, admin store) stay inside a temp folder.
 */
process.env.DATABASE_URL = "";
delete process.env.SANITY_PROJECT_ID;

const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "dg-closet-test-"));
fs.mkdirSync(path.join(sandbox, "data"), { recursive: true });
process.chdir(sandbox);
