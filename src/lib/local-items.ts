/**
 * Text that stays in this browser: CV, job description, and personal statement.
 * It is kept in IndexedDB, separated by account, and never sent to Supabase.
 */
export type LocalItemKind = "cv" | "job-description" | "personal-statement";

export type LocalItem = {
  key: string;
  scope: string;
  kind: LocalItemKind;
  /** The uploaded file's name, or null when the text was pasted. */
  fileName: string | null;
  text: string;
  savedAt: number;
};

export const MAX_TEXT_LENGTH = 100_000;

const DB_NAME = "speakmaster-local";
const DB_VERSION = 1;
const STORE = "items";

/** Signed-in accounts never share items with each other or with a guest. */
export function scopeFor(userId: string | null | undefined): string {
  return userId ? `user:${userId}` : "guest";
}

export function itemKey(scope: string, kind: LocalItemKind): string {
  return `${scope}/${kind}`;
}

export type FileCheck = "ok" | "pdf" | "unsupported" | "too-large";

/** Only plain text can be read for now. PDF reading arrives with slides. */
export function checkTextFile(file: { name: string; type: string; size: number }): FileCheck {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (!name.endsWith(".txt")) return "unsupported";
  // UTF-8 uses at most four bytes for each character.
  return file.size > MAX_TEXT_LENGTH * 4 ? "too-large" : "ok";
}

export async function saveItem(
  scope: string,
  kind: LocalItemKind,
  value: { text: string; fileName: string | null },
): Promise<LocalItem> {
  const text = value.text.trim();
  if (!text) throw new Error("There is no text to save.");
  if (text.length > MAX_TEXT_LENGTH) throw new Error("This text is too long to save.");

  const item: LocalItem = {
    key: itemKey(scope, kind),
    scope,
    kind,
    fileName: value.fileName,
    text,
    savedAt: Date.now(),
  };
  await run("readwrite", (store) => store.put(item));
  return item;
}

export async function loadItem(scope: string, kind: LocalItemKind): Promise<LocalItem | null> {
  const found = await run("readonly", (store) => store.get(itemKey(scope, kind)));
  return (found as LocalItem | undefined) ?? null;
}

export async function removeItem(scope: string, kind: LocalItemKind): Promise<void> {
  await run("readwrite", (store) => store.delete(itemKey(scope, kind)));
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(STORE, { keyPath: "key" });
      // Lets account deletion clear one account's items in slice 8.
      store.createIndex("scope", "scope");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Browser storage is busy in another tab."));
  });
}

/** Resolves when the transaction commits, so "saved" means it is on disk. */
async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}
