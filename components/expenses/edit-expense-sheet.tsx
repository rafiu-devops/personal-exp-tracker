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
import type { Expense } from "@/lib/types";

interface OpenOptions {
  expense: Expense;
}

interface EditExpenseContextValue {
  openEditExpense: (options: OpenOptions) => void;
  closeEditExpense: () => void;
}

const EditExpenseContext = createContext<EditExpenseContextValue | null>(null);

export function EditExpenseProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);
  const [options, setOptions] = useState<OpenOptions | null>(null);

  const openEditExpense = useCallback((next: OpenOptions) => {
    setOptions(next);
    setSessionKey((k) => k + 1); // remount the form so the new expense loads fresh
    setOpen(true);
  }, []);

  const closeEditExpense = useCallback(() => {
    setOpen(false);
    setOptions(null);
  }, []);

  const value = useMemo<EditExpenseContextValue>(
    () => ({ openEditExpense, closeEditExpense }),
    [openEditExpense, closeEditExpense]
  );

  return (
    <EditExpenseContext.Provider value={value}>
      {children}
      {options && (
        <Sheet
          open={open}
          onClose={closeEditExpense}
          title="Edit expense"
        >
          <ExpenseForm
            key={sessionKey}
            initial={options.expense}
            onSaved={closeEditExpense}
          />
        </Sheet>
      )}
    </EditExpenseContext.Provider>
  );
}

export function useEditExpenseSheet(): EditExpenseContextValue {
  const ctx = useContext(EditExpenseContext);
  if (!ctx) {
    throw new Error("useEditExpenseSheet must be used inside <EditExpenseProvider>");
  }
  return ctx;
}
