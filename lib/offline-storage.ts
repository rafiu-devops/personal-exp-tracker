"use client";

import { deleteDoc, doc, setDoc, updateDoc } from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "./firebase";
import { DEFAULT_CATEGORIES } from "./categories";
import { DEFAULT_ACCOUNTS } from "./accounts";
import { stripUndefined } from "./firestore";
import { isOnline } from "./online";
import type { Account, Category } from "./types";

const OFFLINE_ACCOUNTS_KEY = "mm.offline_accounts";
const OFFLINE_SESSION_KEY = "mm.offline_session";
const PENDING_OPS_PREFIX = "mm.pending_ops.";
const OFFLINE_DATA_PREFIX = "mm.data.";

/** Non-secret cached account metadata (never stores passwords). */
export interface OfflineAccount {
  uid: string;
  email: string;
  name: string;
  createdAt: number;
}

export interface OfflineSession {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  isOffline?: boolean;
}

export type PendingOpKind = "set" | "update" | "delete";

export interface PendingOp {
  opId: string;
  collection: string;
  docId: string;
  kind: PendingOpKind;
  payload?: Record<string, unknown>;
  timestamp: number;
}

/* ---------------------------------------------------- Cached Account Meta */

export function getOfflineAccounts(): OfflineAccount[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFLINE_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<OfflineAccount> & { password?: string }>;
    // Strip any legacy plaintext password fields left over from older versions.
    return parsed
      .filter((a) => typeof a.uid === "string" && typeof a.email === "string")
      .map((a) => ({
        uid: a.uid!,
        email: a.email!,
        name: a.name ?? a.email!.split("@")[0] ?? "You",
        createdAt: a.createdAt ?? Date.now(),
      }));
  } catch {
    return [];
  }
}

export function saveOfflineAccount(account: OfflineAccount): void {
  if (typeof localStorage === "undefined") return;
  try {
    const existing = getOfflineAccounts().filter(
      (a) => a.email.toLowerCase() !== account.email.toLowerCase()
    );
    existing.push({
      uid: account.uid,
      email: account.email,
      name: account.name,
      createdAt: account.createdAt,
    });
    localStorage.setItem(OFFLINE_ACCOUNTS_KEY, JSON.stringify(existing));
  } catch (err) {
    console.error("Failed to save offline account metadata", err);
  }
}

export function findOfflineAccount(email: string): OfflineAccount | undefined {
  const normalized = email.trim().toLowerCase();
  return getOfflineAccounts().find((a) => a.email.toLowerCase() === normalized);
}

/* --------------------------------------------------- Active Offline Session */

export function getOfflineSession(): OfflineSession | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(OFFLINE_SESSION_KEY);
    return raw ? (JSON.parse(raw) as OfflineSession) : null;
  } catch {
    return null;
  }
}

export function setOfflineSession(session: OfflineSession | null): void {
  if (typeof localStorage === "undefined") return;
  try {
    if (session) {
      localStorage.setItem(OFFLINE_SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(OFFLINE_SESSION_KEY);
    }
  } catch {
    // Ignore quota issues.
  }
}

export function clearOfflineSession(): void {
  setOfflineSession(null);
}

/**
 * Clean up legacy plaintext pending signup/login queue if present from older builds.
 */
export function purgeLegacyPendingSync(): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem("mm.pending_sync");
  } catch {
    // Ignore.
  }
}

/* ------------------------------------------------- Local Collections Storage */

export function getOfflineCollection<T>(uid: string, collectionName: string): T[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const key = `${OFFLINE_DATA_PREFIX}${uid}.${collectionName}`;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

export function setOfflineCollection<T>(uid: string, collectionName: string, items: T[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    const key = `${OFFLINE_DATA_PREFIX}${uid}.${collectionName}`;
    localStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    console.error("Failed to save offline collection", collectionName, err);
  }
}

/**
 * Seed initial default categories and accounts for an offline user.
 */
export function seedOfflineUserData(uid: string): void {
  const existingCats = getOfflineCollection<Category>(uid, "categories");
  if (existingCats.length === 0) {
    const cats: Category[] = DEFAULT_CATEGORIES.map((cat, idx) => ({
      ...cat,
      id: `cat_off_${Date.now()}_${idx}`,
      createdAt: Date.now(),
    }));
    setOfflineCollection(uid, "categories", cats);
  }

  const existingAccounts = getOfflineCollection<Account>(uid, "accounts");
  if (existingAccounts.length === 0) {
    const accs: Account[] = DEFAULT_ACCOUNTS.map((acc, idx) => ({
      ...acc,
      id: `acc_off_${Date.now()}_${idx}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }));
    setOfflineCollection(uid, "accounts", accs);
  }
}

export function clearOfflineUserData(uid: string): void {
  if (typeof localStorage === "undefined") return;
  const collections = [
    "categories",
    "accounts",
    "expenses",
    "settlements",
    "credits",
    "incomes",
    "transfers",
    "groups",
    "people",
  ];
  for (const c of collections) {
    try {
      localStorage.removeItem(`${OFFLINE_DATA_PREFIX}${uid}.${c}`);
    } catch {
      // Ignore.
    }
  }
  clearPendingOps(uid);
}

/* ----------------------------------------------------- Durable Pending Ops */

export function getPendingOps(uid: string): PendingOp[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(`${PENDING_OPS_PREFIX}${uid}`);
    return raw ? (JSON.parse(raw) as PendingOp[]) : [];
  } catch {
    return [];
  }
}

function savePendingOps(uid: string, ops: PendingOp[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    if (ops.length === 0) {
      localStorage.removeItem(`${PENDING_OPS_PREFIX}${uid}`);
    } else {
      localStorage.setItem(`${PENDING_OPS_PREFIX}${uid}`, JSON.stringify(ops));
    }
  } catch (err) {
    console.error("Failed to save pending ops", err);
  }
}

export function clearPendingOps(uid: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(`${PENDING_OPS_PREFIX}${uid}`);
  } catch {
    // Ignore.
  }
}

/**
 * Queue a Firestore mutation for reliable background sync.
 * Coalesces repeated mutations targeting the same (collection, docId) so the
 * queue stays compact and in-order.
 */
export function enqueuePendingOp(
  uid: string,
  op: Omit<PendingOp, "opId" | "timestamp">
): PendingOp {
  const entry: PendingOp = {
    ...op,
    opId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };

  const current = getPendingOps(uid);
  const existingIdx = current.findIndex(
    (item) => item.collection === op.collection && item.docId === op.docId
  );

  if (existingIdx === -1) {
    current.push(entry);
    savePendingOps(uid, current);
    return entry;
  }

  const prev = current[existingIdx];

  if (op.kind === "delete") {
    // Delete overrides any prior set/update for this doc.
    current[existingIdx] = entry;
  } else if (op.kind === "update" && (prev.kind === "set" || prev.kind === "update")) {
    // Merge patch into previous set/update so nothing is lost.
    current[existingIdx] = {
      ...prev,
      opId: entry.opId,
      payload: { ...(prev.payload ?? {}), ...(op.payload ?? {}) },
      timestamp: entry.timestamp,
    };
  } else {
    // "set" replaces prior op completely.
    current[existingIdx] = entry;
  }

  savePendingOps(uid, current);
  return current[existingIdx];
}

export function removePendingOp(uid: string, opId: string): void {
  const current = getPendingOps(uid);
  const next = current.filter((op) => op.opId !== opId);
  if (next.length !== current.length) {
    savePendingOps(uid, next);
  }
}

/**
 * Apply any un-synced local pending ops on top of an incoming Firestore
 * snapshot so local offline edits are NEVER reverted by a snapshot before
 * they finish syncing to the server.
 */
export function applyPendingOps<T extends { id: string }>(
  snapshotItems: T[],
  ops: PendingOp[],
  collectionName: string
): T[] {
  const relevant = ops.filter((op) => op.collection === collectionName);
  if (relevant.length === 0) return snapshotItems;

  const map = new Map<string, T>();
  for (const item of snapshotItems) {
    map.set(item.id, item);
  }

  for (const op of relevant) {
    if (op.kind === "delete") {
      map.delete(op.docId);
    } else if (op.kind === "set" && op.payload) {
      map.set(op.docId, { ...(op.payload as T), id: op.docId });
    } else if (op.kind === "update" && op.payload) {
      const existing = map.get(op.docId);
      if (existing) {
        map.set(op.docId, { ...existing, ...(op.payload as Partial<T>), id: op.docId });
      }
    }
  }

  return [...map.values()];
}

const activeFlushes = new Set<string>();

/**
 * Silently flush all queued mutations for a signed-in Firebase user.
 * Safe to call repeatedly; concurrent calls for the same UID are skipped.
 */
export async function flushPendingOps(uid: string): Promise<number> {
  if (!uid || uid.startsWith("offline_")) return 0;
  if (!isOnline() || !isFirebaseConfigured()) return 0;
  if (activeFlushes.has(uid)) return 0;

  const ops = getPendingOps(uid);
  if (ops.length === 0) return 0;

  activeFlushes.add(uid);
  let flushed = 0;
  try {
    const db = getDb();
    for (const op of ops) {
      if (!isOnline()) break;
      const ref = doc(db, "users", uid, op.collection, op.docId);
      try {
        if (op.kind === "delete") {
          await deleteDoc(ref);
        } else if (op.kind === "update") {
          await updateDoc(ref, stripUndefined(op.payload ?? {}));
        } else {
          await setDoc(ref, stripUndefined(op.payload ?? {}), { merge: true });
        }
        removePendingOp(uid, op.opId);
        flushed += 1;
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code: unknown }).code)
            : "";
        // If updating a doc that no longer exists on server, drop the dead op.
        if (op.kind === "update" && code === "not-found") {
          removePendingOp(uid, op.opId);
          continue;
        }
        // Keep the op queued so it retries on the next online event.
        console.warn("Pending op sync deferred:", op.collection, op.docId, err);
        break;
      }
    }
  } finally {
    activeFlushes.delete(uid);
  }
  return flushed;
}
