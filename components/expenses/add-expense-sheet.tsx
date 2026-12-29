"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Sheet } from "@/components/ui";
import { ExpenseForm } from "@/components/expenses/expense-form";
import type { ExpenseKind } from "@/lib/types";

interface OpenOptions {
  kind?: ExpenseKind;
  groupId?: string;
}

interface AddExpenseContextValue {
  openAddExpense: (options?: OpenOptions) => void;
  closeAddExpense: () => void;
}

const AddExpenseContext = createContext<AddExpenseContextValue | null>(null);

export function AddExpenseProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);
  const [options, setOptions] = useState<OpenOptions>({ kind: "personal", groupId: "" });

  const openAddExpense = useCallback((next?: OpenOptions) => {
    setOptions({
      kind: next?.kind ?? (next?.groupId ? "shared" : "personal"),
      groupId: next?.groupId ?? "",
    });
    setSessionKey((k) => k + 1);
    setOpen(true);
  }, []);

  const closeAddExpense = useCallback(() => {
    setOpen(false);
  }, []);

  const value = useMemo<AddExpenseContextValue>(
    () => ({ openAddExpense, closeAddExpense }),
    [openAddExpense, closeAddExpense]
  );

  return (
    <AddExpenseContext.Provider value={value}>
      {children}
      <Sheet
        open={open}
        onClose={closeAddExpense}
        title={options.kind === "shared" ? "Add group expense" : "Add expense"}
      >
        <ExpenseForm
          key={sessionKey}
          defaultKind={options.kind ?? "personal"}
          defaultGroupId={options.groupId ?? ""}
          onSaved={closeAddExpense}
        />
      </Sheet>
    </AddExpenseContext.Provider>
  );
}

export function useAddExpenseSheet(): AddExpenseContextValue {
  const ctx = useContext(AddExpenseContext);
  if (!ctx) {
    throw new Error("useAddExpenseSheet must be used inside <AddExpenseProvider>");
  }
  return ctx;
}
