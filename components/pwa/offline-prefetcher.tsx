"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useOnline } from "@/lib/online";

/**
 * Prefetch all app routes while online so every tab, form, and detail screen
 * navigates in milliseconds and works offline with cached RSC payloads.
 */
const ROUTES = [
  "/dashboard",
  "/expenses",
  "/expenses/new",
  "/expenses/detail",
  "/expenses/edit",
  "/accounts",
  "/people",
  "/groups",
  "/groups/new",
  "/groups/detail",
  "/balances",
  "/credits",
  "/credits/new",
  "/owed-to-you",
  "/you-owe",
  "/notifications",
  "/reports",
  "/settings",
];

export function OfflinePrefetcher() {
  const router = useRouter();
  const online = useOnline();

  useEffect(() => {
    if (!online) return;
    for (const route of ROUTES) {
      try {
        router.prefetch(route);
      } catch {
        // Prefetching is best-effort; ignore failures.
      }
    }
  }, [online, router]);

  return null;
}
