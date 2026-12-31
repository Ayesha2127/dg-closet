import fs from "fs/promises";
import path from "path";
import {
  dbEnabled,
  getDocument,
  putDocument,
  updateDocument,
  updateDocuments,
} from "./db";

const DATA_DIR = path.join(process.cwd(), "data");

export function dataPath(...parts: string[]): string {
  return path.join(DATA_DIR, ...parts);
}

export async function readJson<T>(name: string, fallback: T): Promise<T> {
  if (dbEnabled()) return getDocument<T>(name, fallback);
  try {
    const raw = await fs.readFile(dataPath(name), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson(name: string, value: unknown): Promise<void> {
  if (dbEnabled()) return putDocument(name, value);
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(dataPath(name), JSON.stringify(value, null, 2), "utf8");
}

let jsonMutationQueue: Promise<unknown> = Promise.resolve();

function queueJsonMutation<T>(task: () => Promise<T>): Promise<T> {
  const run = jsonMutationQueue.catch(() => undefined).then(task);
  jsonMutationQueue = run;
  return run;
}

export async function updateJson<T>(
  name: string,
  fallback: T,
  mutate: (current: T) => T | Promise<T>,
): Promise<T> {
  if (dbEnabled()) return updateDocument<T>(name, fallback, mutate);

  return queueJsonMutation(async () => {
    const next = await mutate(await readJson(name, fallback));
    await writeJson(name, next);
    return next;
  });
}

export async function updateJsonDocuments<T extends Record<string, unknown>>(
  names: string[],
  fallbacks: T,
  mutate: (current: T) => T | Promise<T>,
): Promise<T> {
  const uniqueNames = [...new Set(names)];
  const logicalName = (name: string) => name.replace(/\.json$/, "");
  const fallbackFor = (name: string) => {
    const record = fallbacks as Record<string, unknown>;
    return record[name] ?? record[logicalName(name)];
  };
  const exactFallbacks: Record<string, unknown> = {};
  for (const name of uniqueNames) exactFallbacks[name] = fallbackFor(name);

  if (dbEnabled()) {
    const updated = await updateDocuments(uniqueNames, exactFallbacks, async (current) => {
      const logicalCurrent = { ...current } as Record<string, unknown>;
      for (const name of uniqueNames) logicalCurrent[logicalName(name)] = current[name];
      const nextLogical = await mutate(logicalCurrent as T);
      const exactNext: Record<string, unknown> = { ...current };
      for (const name of uniqueNames) {
        exactNext[name] =
          (nextLogical as Record<string, unknown>)[logicalName(name)] ??
          (nextLogical as Record<string, unknown>)[name];
      }
      return exactNext;
    });
    const logicalResult = { ...updated } as Record<string, unknown>;
    for (const name of uniqueNames) logicalResult[logicalName(name)] = updated[name];
    return logicalResult as T;
  }

  return queueJsonMutation(async () => {
    const logicalCurrent = { ...fallbacks } as Record<string, unknown>;
    for (const name of uniqueNames) {
      logicalCurrent[logicalName(name)] = await readJson(name, fallbackFor(name));
    }
    const nextLogical = await mutate(logicalCurrent as T);
    for (const name of uniqueNames) {
      const value =
        (nextLogical as Record<string, unknown>)[logicalName(name)] ??
        (nextLogical as Record<string, unknown>)[name];
      if (value === undefined) throw new Error(`Missing value for document ${name}`);
      await writeJson(name, value);
    }
    return nextLogical;
  });
}
