"use client";

import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "./firebase";
import { isOnline } from "./online";
import { useAuth } from "./auth-context";
import type { AppNotification } from "./types";

const INBOX_KEY_PREFIX = "mm.notifications.inbox.";
const SENT_KEY_PREFIX = "mm.notifications.sent.";

function readCache(key: string): AppNotification[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as AppNotification[]) : [];
  } catch {
    return [];
  }
}

function writeCache(key: string, items: AppNotification[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors.
  }
}

export async function sendNotificationByEmail(params: {
  fromUid: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  title?: string;
  message: string;
}): Promise<AppNotification> {
  const normalizedEmail = params.toEmail.trim().toLowerCase();
  const message = params.message.trim();
  const title = params.title?.trim() || undefined;

  if (!normalizedEmail) {
    throw new Error("Enter the recipient's email address.");
  }
  if (!message) {
    throw new Error("Enter a message to send.");
  }
  if (!isOnline() || !isFirebaseConfigured()) {
    throw new Error("Sending notifications requires an internet connection.");
  }
  if (normalizedEmail === params.fromEmail.trim().toLowerCase()) {
    throw new Error("You cannot send a notification to yourself.");
  }

  const db = getDb();
  const usersQuery = query(collection(db, "users"), where("email", "==", normalizedEmail));
  const userSnap = await getDocs(usersQuery);

  if (userSnap.empty) {
    throw new Error("No Expenza user found with that email.");
  }

  const recipientDoc = userSnap.docs[0];
  const recipientData = recipientDoc.data() as { uid?: string; email?: string };
  const toUid = recipientData.uid ?? recipientDoc.id;

  const id = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const notification: AppNotification = {
    id,
    fromUid: params.fromUid,
    fromEmail: params.fromEmail.trim().toLowerCase(),
    fromName: params.fromName || params.fromEmail.split("@")[0] || "User",
    toUid,
    toEmail: normalizedEmail,
    ...(title ? { title } : {}),
    message,
    read: false,
    createdAt: Date.now(),
  };

  await setDoc(doc(db, "notifications", id), notification);

  const sentKey = SENT_KEY_PREFIX + params.fromUid;
  const cachedSent = readCache(sentKey);
  writeCache(sentKey, [notification, ...cachedSent.filter((n) => n.id !== id)]);

  return notification;
}

export async function markNotificationRead(uid: string, id: string): Promise<void> {
  const inboxKey = INBOX_KEY_PREFIX + uid;
  const updated = readCache(inboxKey).map((n) => (n.id === id ? { ...n, read: true } : n));
  writeCache(inboxKey, updated);

  if (isOnline() && isFirebaseConfigured() && !uid.startsWith("offline_")) {
    try {
      await updateDoc(doc(getDb(), "notifications", id), { read: true });
    } catch (err) {
      console.warn("Could not mark notification read online:", err);
    }
  }
}

export function useNotifications() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [inbox, setInbox] = useState<AppNotification[]>([]);
  const [sent, setSent] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!uid) {
      setInbox([]);
      setSent([]);
      return;
    }

    const inboxKey = INBOX_KEY_PREFIX + uid;
    const sentKey = SENT_KEY_PREFIX + uid;
    setInbox(readCache(inboxKey));
    setSent(readCache(sentKey));

    if (uid.startsWith("offline_") || !isFirebaseConfigured()) {
      return;
    }

    setLoading(isOnline());
    const db = getDb();

    const inboxQuery = query(collection(db, "notifications"), where("toUid", "==", uid));
    const sentQuery = query(collection(db, "notifications"), where("fromUid", "==", uid));

    const unsubInbox = onSnapshot(
      inboxQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ ...(d.data() as AppNotification), id: d.id }))
          .sort((a, b) => b.createdAt - a.createdAt);
        setInbox(items);
        writeCache(inboxKey, items);
        setLoading(false);
      },
      (err) => {
        console.warn("Inbox subscription error:", err);
        setLoading(false);
      }
    );

    const unsubSent = onSnapshot(
      sentQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ ...(d.data() as AppNotification), id: d.id }))
          .sort((a, b) => b.createdAt - a.createdAt);
        setSent(items);
        writeCache(sentKey, items);
        setLoading(false);
      },
      (err) => {
        console.warn("Sent subscription error:", err);
        setLoading(false);
      }
    );

    return () => {
      unsubInbox();
      unsubSent();
    };
  }, [uid]);

  const unreadCount = inbox.filter((n) => !n.read).length;

  return {
    inbox,
    sent,
    unreadCount,
    loading,
  };
}
