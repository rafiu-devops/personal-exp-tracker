"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { Fab } from "@/components/clay";
import { BottomNav } from "./bottom-nav";
import { LeftRail } from "./rail";
import { DesktopSidebar, SidebarProvider } from "./sidebar";
import { PageTransition } from "./page-transition";
import { OfflinePrefetcher } from "@/components/pwa/offline-prefetcher";
import {
  AddExpenseProvider,
  useAddExpenseSheet,
} from "@/components/expenses/add-expense-sheet";
import { EditExpenseProvider } from "@/components/expenses/edit-expense-sheet";

function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { openAddExpense } = useAddExpenseSheet();
  const hideFloatingNav = pathname === "/balances";
  const hideFab =
    hideFloatingNav ||
    pathname.includes("/detail") ||
    pathname.includes("/new") ||
    pathname.includes("/edit");

  return (
    <div className="flex min-h-dvh flex-col relative">
      <OfflinePrefetcher />

      {/* Desktop: persistent sidebar */}
      <div className="hidden lg:block">
        <DesktopSidebar />
      </div>

      <main
        className={cn(
          "flex-1 min-h-0 px-4 pb-28 pt-3 sm:pl-[88px] sm:pr-4 sm:pb-4 sm:pt-3 lg:pl-[264px] lg:px-6 lg:py-4"
        )}
      >
        <PageTransition>{children}</PageTransition>
      </main>

      {/* Mobile: floating bottom pill nav + FAB */}
      <div className="sm:hidden">
        {!hideFloatingNav && <BottomNav />}
        {!hideFab && <Fab onClick={() => openAddExpense({ kind: "personal" })} />}
      </div>

      {/* Tablet: left rail + FAB */}
      <div className="hidden sm:block lg:hidden">
        {!hideFloatingNav && <LeftRail />}
        {!hideFab && (
          <Fab
            className="!bottom-4"
            onClick={() => openAddExpense({ kind: "personal" })}
          />
        )}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <AddExpenseProvider>
        <EditExpenseProvider>
          <ShellInner>{children}</ShellInner>
        </EditExpenseProvider>
      </AddExpenseProvider>
    </SidebarProvider>
  );
}
