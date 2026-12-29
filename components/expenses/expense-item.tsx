"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { selfShareOf } from "@/lib/selectors";
import { formatDayLabel } from "@/lib/format";
import { SELF_ID, type Expense } from "@/lib/types";
import { cn } from "@/lib/cn";
import { MoneyText } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { IconTile } from "@/components/clay";
import { ExpenseDetailSheet } from "@/components/expenses/expense-detail-sheet";

export function ExpenseItem({
  expense,
  className,
}: {
  expense: Expense;
  className?: string;
}) {
  const { profile } = useAuth();
  const { resolveCategory, resolveName, groups } = useData();
  const [open, setOpen] = useState(false);

  const currency = profile?.currency ?? "PKR";
  const category = resolveCategory(expense.categoryId);
  const group = groups.find((g) => g.id === expense.groupId);
  const share = selfShareOf(expense);
  const isShared = expense.kind === "shared";

  const subtitleParts = [category?.name ?? "Uncategorised"];
  if (group) subtitleParts.push(group.name);
  else if (isShared && expense.payerId !== SELF_ID) {
    subtitleParts.push(`${resolveName(expense.payerId)} paid`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "expense-row w-full text-left transition-transform active:scale-[.97]",
          className
        )}
      >
        <IconTile
          color={category?.color ?? "var(--clay-lavender)"}
          className="expense-row-icon"
        >
          <Illustration name={category?.icon ?? "other"} size={26} />
        </IconTile>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-semibold text-foreground">
              {expense.title?.trim() || category?.name || "Expense"}
            </span>
            {isShared && (
              <span className="shrink-0 rounded-full bg-brand/10 px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                SHARED
              </span>
            )}
          </div>
          <div className="truncate text-xs text-foreground/50">
            {subtitleParts.join(" · ")}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <MoneyText amount={share} currency={currency} className="font-semibold" />
          <div className="text-[11px] text-foreground/40">
            {formatDayLabel(expense.date)}
          </div>
        </div>
      </button>

      <ExpenseDetailSheet
        expense={open ? expense : null}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
