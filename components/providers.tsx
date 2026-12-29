"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "./toast";
import { AuthProvider } from "@/lib/auth-context";
import { DataProvider } from "@/lib/data-context";
import { BalanceVisibilityProvider } from "@/lib/balance-visibility";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <DataProvider>
          <BalanceVisibilityProvider>{children}</BalanceVisibilityProvider>
        </DataProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

