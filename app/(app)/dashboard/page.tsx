"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSidebar } from "@/components/layout/sidebar";
import {
  Avatar,
  EmptyState,
  MoneyText,
} from "@/components/ui";
import { ExpenseItem } from "@/components/expenses/expense-item";
import { DonutChart } from "@/components/dashboard/category-chart";
import { Illustration } from "@/components/illustrations";
import { SettlementSheet, type SettlementPreset } from "@/components/settlement/settlement-sheet";
import { useAddExpenseSheet } from "@/components/expenses/add-expense-sheet";
import { BellIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import { useNotifications } from "@/lib/notifications";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { useBalanceVisibility } from "@/lib/balance-visibility";
import { computeAccountBalances, totalAccountBalance } from "@/lib/accounts";
import { computeSelfBalances } from "@/lib/balances";
import { categoryBreakdown, dashboardTotals, recentExpenses } from "@/lib/selectors";
import { formatMoney, startOfMonthISO } from "@/lib/format";
import { ClayCard as Card, IconTile, SectionLabel } from "@/components/clay";

export default function DashboardPage() {
  const { profile } = useAuth();
  const { open: openSidebar } = useSidebar();
  const { hidden, toggle } = useBalanceVisibility();
  const { unreadCount } = useNotifications();
  const { openAddExpense } = useAddExpenseSheet();
  const { expenses, settlements, credits, categories, accounts, incomes, transfers, resolveName, loading } =
    useData();
  const currency = profile?.currency ?? "PKR";
  const [settlePreset, setSettlePreset] = useState<SettlementPreset | null>(null);

  const totals = useMemo(() => dashboardTotals(expenses), [expenses]);
  const balances = useMemo(
    () => computeSelfBalances(expenses, settlements, credits),
    [expenses, settlements, credits]
  );
  const accountBalances = useMemo(
    () => computeAccountBalances(accounts, expenses, settlements, incomes, transfers, credits),
    [accounts, expenses, settlements, incomes, transfers, credits]
  );
  const netWorth = useMemo(() => totalAccountBalance(accountBalances), [accountBalances]);
  const breakdown = useMemo(
    () =>
      categoryBreakdown(expenses, { from: startOfMonthISO() }).map((entry) => {
        const category = categories.find((c) => c.id === entry.categoryId);
        return {
          name: category?.name ?? "Other",
          value: entry.total,
          color: category?.color ?? "var(--clay-category-other)",
        };
      }),
    [expenses, categories]
  );
  const recent = useMemo(() => recentExpenses(expenses, 5), [expenses]);

  const firstName = (profile?.name ?? "there").split(" ")[0];

  if (loading) {
    return (
      <div className="dashboard-page" aria-busy="true" aria-label="Loading dashboard">
        <div className="dashboard-skeleton-header dashboard-skeleton-card" />
        <div className="dashboard-skeleton-balance dashboard-skeleton-card" />
        <div className="dashboard-skeleton-trio">
          <div className="dashboard-skeleton-card" /><div className="dashboard-skeleton-card" />
        </div>
        <div className="dashboard-skeleton-actions">
          <div className="dashboard-skeleton-card" /><div className="dashboard-skeleton-card" />
        </div>
        <div className="dashboard-skeleton-chart dashboard-skeleton-card" />
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="dashboard-greeting">
          <button type="button" onClick={openSidebar} aria-label="Open menu" className="dashboard-avatar overflow-hidden">
            {profile?.photoURL ? <img src={profile.photoURL} alt="" className="h-full w-full object-cover" /> : (profile?.name ?? "You").split(/\s+/).map((part) => part[0]).slice(0,2).join("").toUpperCase()}
          </button>
          <div className="min-w-0">
            <h1 className="dashboard-hi">Hi, {firstName}</h1>
            <p className="dashboard-subtitle">Here&apos;s your money at a glance</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/notifications"
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
            className="relative flex h-11 w-11 items-center justify-center rounded-[16px] bg-surface text-foreground shadow-clay transition-transform active:scale-[.96]"
          >
            <BellIcon className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-negative" />
            )}
          </Link>
          <button
            type="button"
            onClick={() => openAddExpense({ kind: "personal" })}
            className="dashboard-add-button"
          >
            Add expense
          </button>
        </div>
      </header>

      {/* Headline balance */}
      <Card className="dashboard-balance">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="dashboard-total-label">Total balance</p>
            <p className="dashboard-total-amount">
              {hidden ? "Rs ••••" : formatMoney(netWorth, currency)}
            </p>
            <p className="dashboard-account-count">
              {accounts.length} account{accounts.length === 1 ? "" : "s"}
            </p>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={hidden ? "Show balances" : "Hide balances"}
            aria-pressed={hidden}
            className="dashboard-visibility flex shrink-0 items-center justify-center text-white transition-transform active:scale-[.97]"
          >
            {hidden ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
          </button>
        </div>
        <div className="dashboard-balance-chips">
          <div className="dashboard-balance-chip">
            <p className="opacity-80">Spent this month</p>
            <p>
              {hidden ? "••••" : formatMoney(totals.month.total, currency)}
            </p>
          </div>
          <div className="dashboard-balance-chip">
            <p className="opacity-80">Today</p>
            <p>
              {hidden ? "••••" : formatMoney(totals.today.total, currency)}
            </p>
          </div>
        </div>
      </Card>

      {/* Accounts */}
      <div className="dashboard-accounts">
        <SectionLabel
          title="Accounts"
          action={
            <Link href="/accounts" className="text-[11px] font-extrabold tracking-[1px] text-brand">
              Manage
            </Link>
          }
        />
        {accounts.length === 0 ? (
          <Card className="text-sm text-foreground/60">
            No accounts yet.{" "}
            <Link href="/accounts" className="font-semibold text-brand">
              Set them up
            </Link>{" "}
            to track cash, wallet, savings and cards.
          </Card>
        ) : (
          <div className="dashboard-account-grid">
            {accounts.map((account) => (
              <Link
                key={account.id}
                href="/accounts"
                className="dashboard-account-tile transition-transform active:scale-[.97]"
              >
                <IconTile color="var(--clay-mint-tile)" className="!text-[var(--clay-wallet-icon)]">
                  <Illustration name={account.icon} size={22} />
                </IconTile>
                <span className="dashboard-account-tile-name">
                  {account.name}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Balance summary: only You owe & Owed to you (separate pages) */}
      <div className="dashboard-trio">
        <Link
          href="/you-owe"
          className="dashboard-trio-card transition-transform active:scale-[.97]"
        >
          <p>You owe</p>
          <p className="mt-1 text-negative">
            {hidden ? "••••" : formatMoney(balances.youOwe, currency)}
          </p>
        </Link>
        <Link
          href="/owed-to-you"
          className="dashboard-trio-card transition-transform active:scale-[.97]"
        >
          <p>Owed to you</p>
          <p className="mt-1 text-positive">
            {hidden ? "••••" : formatMoney(balances.youAreOwed, currency)}
          </p>
        </Link>
      </div>

      {/* Quick actions: only Expense & Group expense */}
      <div className="dashboard-actions">
        <QuickAction
          onClick={() => openAddExpense({ kind: "personal" })}
          icon={<Illustration name="bills" size={26} />}
          label="Expense"
        />
        <QuickAction
          onClick={() => openAddExpense({ kind: "shared" })}
          icon={<Illustration name="group" size={26} />}
          label="Group expense"
        />
      </div>

      {/* Spending by category */}
      {breakdown.length > 0 && (
        <Card className="dashboard-category-card">
          <SectionLabel
            title="This month by category"
            action={
              <Link href="/reports" className="text-xs font-semibold text-brand">
                Reports
              </Link>
            }
          />
          <DonutChart data={breakdown} />
        </Card>
      )}

      {/* Who owes whom */}
      {balances.byPerson.length > 0 && (
        <div>
          <SectionLabel title="Balances" />
          <Card className="gap-2 p-0">
            {balances.byPerson.slice(0, 6).map((b) => (
              <button
                type="button"
                key={b.personId}
                onClick={() =>
                  setSettlePreset({
                    personId: b.personId,
                    direction: b.net > 0 ? "theyOwe" : "iOwe",
                    amount: Math.abs(b.net),
                  })
                }
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-surface-muted active:bg-surface-muted"
              >
                <Avatar name={resolveName(b.personId)} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{resolveName(b.personId)}</p>
                  <p className="text-xs text-foreground/50">
                    {b.net > 0 ? "owes you" : "you owe"}
                  </p>
                </div>
                <MoneyText amount={Math.abs(b.net)} currency={currency} className="font-semibold" />
                <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
                  Settle
                </span>
              </button>
            ))}
          </Card>
        </div>
      )}

      {/* Recent expenses */}
      <div className="dashboard-recent">
        <SectionLabel
          title="Recent"
          action={
            <Link href="/expenses" className="text-xs font-semibold text-brand">
              View all
            </Link>
          }
        />
        {recent.length === 0 ? (
          <EmptyState
            icon={<Illustration name="bills" size={40} />}
            title="No expenses yet"
            description="Tap + to record your first expense — it takes seconds."
            action={
              <button
                type="button"
                onClick={() => openAddExpense({ kind: "personal" })}
                className="inline-flex h-11 items-center rounded-[20px] bg-brand px-5 text-sm font-semibold text-brand-foreground"
              >
                Add your first expense
              </button>
            }
          />
        ) : (
          <div className="space-y-2">
            {recent.map((expense) => (
              <ExpenseItem key={expense.id} expense={expense} />
            ))}
          </div>
        )}
      </div>

      <SettlementSheet
        open={settlePreset !== null}
        onClose={() => setSettlePreset(null)}
        preset={settlePreset ?? undefined}
      />
    </div>
  );
}

function QuickAction({
  onClick,
  icon,
  label,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="dashboard-action transition-transform active:scale-[.97]"
    >
      <IconTile color={label === "Expense" ? "var(--clay-lavender)" : label === "Group expense" ? "var(--clay-pink-tile)" : "var(--clay-mint-tile)"}>{icon}</IconTile>
      <span>{label}</span>
    </button>
  );
}

