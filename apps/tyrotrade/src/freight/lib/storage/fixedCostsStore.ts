import { msalInstance } from "@/lib/msal";
import type { FixedCostsResult } from "@/freight/lib/dataverse/fixedCosts";


const DB_NAME = "tyrotrade-fc-v1";
const STORE = "lines";
const MAX_PER_USER = 8;

interface Entry {
  upn: string;
  key: string;
  result: FixedCostsResult;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function currentUpn(): string {
  const a = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0];
  return String(a?.username ?? "").trim().toLowerCase();
}

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function readFixedCosts(key: string): Promise<FixedCostsResult | null> {
  const upn = currentUpn();
  if (!upn) return null;
  try {
    const db = await openDb();
    const entry = (await done(db.transaction(STORE).objectStore(STORE).get(`${upn}|${key}`))) as Entry | undefined;
    return entry?.upn === upn ? entry.result : null;
  } catch {
    return null;
  }
}

export async function writeFixedCosts(key: string, result: FixedCostsResult): Promise<void> {
  const upn = currentUpn();
  if (!upn) return;
  try {
    const db = await openDb();
    const store = db.transaction(STORE, "readwrite").objectStore(STORE);
    store.put({ upn, key, result } satisfies Entry, `${upn}|${key}`);
    const all = (await done(store.getAll())) as Entry[];
    const mine = all.filter((e) => e.upn === upn).sort((a, b) => a.result.fetchedAt - b.result.fetchedAt);
    for (const old of mine.slice(0, Math.max(0, mine.length - MAX_PER_USER))) store.delete(`${upn}|${old.key}`);
  } catch {
  }
}

export async function clearFixedCosts(): Promise<void> {
  try {
    const db = await openDb();
    await done(db.transaction(STORE, "readwrite").objectStore(STORE).clear());
  } catch {
  }
}
