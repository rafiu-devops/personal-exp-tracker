"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Chip, EmptyState, Input, Select } from "@/components/ui";
import { ExpenseItem } from "@/components/expenses/expense-item";
import { CategoryManager } from "@/components/categories/category-manager";
import { Illustration } from "@/components/illustrations";
import { SearchIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { filterExpenses, selfShareOf } from "@/lib/selectors";
import { formatDayLabel, formatMoney } from "@/lib/format";
import type { ExpenseKind } from "@/lib/types";
import { SectionLabel } from "@/components/clay";

type KindFilter = "all" | ExpenseKind;

export default function ExpensesPage() {
  const { profile } = useAuth();
  const { expenses, categories, groups } = useData();
  const currency = profile?.currency ?? "PKR";
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<KindFilter>("all");
  const [categoryId, setCategoryId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [showGroupFilter, setShowGroupFilter] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);

  // Clear the category filter if its category is deleted in the manager.
  useEffect(() => {
    if (categoryId && !categories.some((c) => c.id === categoryId)) {
      setCategoryId("");
    }
  }, [categories, categoryId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filterExpenses(expenses).filter((e) => {
      if (kind !== "all" && e.kind !== kind) return false;
      if (categoryId && e.categoryId !== categoryId) return false;
      if (groupId && e.groupId !== groupId) return false;
      if (q) {
        const haystack = `${e.title} ${e.note ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [expenses, query, kind, categoryId, groupId]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const e of filtered) {
      const list = map.get(e.date) ?? [];
      list.push(e);
      map.set(e.date, list);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const totalShown = filtered.reduce((acc, e) => acc + selfShareOf(e), 0);
  const hasAny = expenses.length > 0;

  return (
    <div className="expenses-page space-y-4">
      <PageHeader title="Expenses" subtitle={`${filtered.length} shown · ${formatMoney(totalShown, currency)}`} back="/dashboard" />

      <div className="expenses-filters space-y-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/40" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or note..."
            className="expenses-search pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(["all", "personal", "shared"] as KindFilter[]).map((k) => (
            <Chip key={k} active={kind === k} onClick={() => setKind(k)} className="expenses-filter-chip">
              {k === "all" ? "All" : k === "personal" ? "Personal" : "Shared"}
            </Chip>
          ))}
          {groups.length > 0 && (
            <Chip
              active={showGroupFilter || groupId !== ""}
              onClick={() => {
                setShowGroupFilter((prev) => {
                  const next = !prev;
                  if (!next) setGroupId("");
                  return next;
                });
              }}
              className="expenses-filter-chip"
            >
              {groupId ? groups.find((g) => g.id === groupId)?.name ?? "Groups" : "Groups"}
            </Chip>
          )}
        </div>

        {(showGroupFilter || groupId !== "") && groups.length > 0 && (
          <Select className="expenses-group-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">All groups</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        )}

        <div className="space-y-2">
          <SectionLabel title="Categories" className="expenses-section-label">
            <button
              type="button"
              onClick={() => setManagerOpen(true)}
              className="expenses-manage"
            >
              Manage
            </button>
          </SectionLabel>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <Chip active={categoryId === ""} onClick={() => setCategoryId("")} className="expenses-category-chip">
              All
            </Chip>
            {categories.map((c) => (
              <Chip
                key={c.id}
                active={categoryId === c.id}
                onClick={() => setCategoryId(categoryId === c.id ? "" : c.id)}
                className="expenses-category-chip"
              >
                <Illustration name={c.icon} size={18} />
                {c.name}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      {!hasAny ? (
        <EmptyState
          icon={<Illustration name="bills" size={40} />}
          title="No expenses yet"
          description="Record your first expense to start tracking where your money goes."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Illustration name="search" size={40} />}
          title="Nothing matches"
          description="Try changing the search or filters."
        />
      ) : (
        <div className="space-y-4">
          {grouped.map(([date, items]) => {
            const dayTotal = items.reduce((acc, e) => acc + selfShareOf(e), 0);
            return (
              <div key={date}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="expense-date-label">
                    {formatDayLabel(date)}
                  </span>
                  <span className="expense-date-total">
                    {formatMoney(dayTotal, currency)}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((expense) => (
                    <ExpenseItem key={expense.id} expense={expense} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CategoryManager open={managerOpen} onClose={() => setManagerOpen(false)} />
    </div>
  );
}

