"use client";

import { useMemo, useState } from "react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  MoneyText,
  SectionTitle,
  Sheet,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/clay";
import { EditIcon, TrashIcon } from "@/components/icons";
import { Illustration } from "@/components/illustrations";
import {
  SettlementSheet,
  type SettlementPreset,
} from "@/components/settlement/settlement-sheet";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { useEditExpenseSheet } from "@/components/expenses/edit-expense-sheet";
import { useToast } from "@/components/toast";
import { computeSelfLedger } from "@/lib/balances";
import { formatDate, formatMoney } from "@/lib/format";
import { SELF_ID, type Expense } from "@/lib/types";

interface ExpenseDetailSheetProps {
  expense: Expense | null;
  onClose: () => void;
}

export function ExpenseDetailSheet({ expense, onClose }: ExpenseDetailSheetProps) {
  const { profile } = useAuth();
  const {
    expenses,
    settlements,
    credits,
    groups,
    resolveCategory,
    resolveName,
    resolveAccount,
    deleteExpense,
  } = useData();
  const { toast } = useToast();
  const { openEditExpense } = useEditExpenseSheet();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [preset, setPreset] = useState<SettlementPreset | null>(null);

  const currency = profile?.currency ?? "PKR";
  const ledger = useMemo(
    () => computeSelfLedger(expenses, settlements, undefined, credits),
    [expenses, settlements, credits]
  );

  // Keep showing the latest version from context in case it updated while open.
  const liveExpense = expense
    ? expenses.find((e) => e.id === expense.id) ?? expense
    : null;

  const category = liveExpense ? resolveCategory(liveExpense.categoryId) : undefined;
  const group = liveExpense
    ? groups.find((g) => g.id === liveExpense.groupId)
    : undefined;
  const account = liveExpense?.accountId
    ? resolveAccount(liveExpense.accountId)
    : undefined;
  const isShared = liveExpense?.kind === "shared";
  const payerIsSelf = liveExpense?.payerId === SELF_ID;
  const selfSplit = liveExpense?.splits.find((s) => s.personId === SELF_ID);
  const others = liveExpense?.splits.filter((s) => s.personId !== SELF_ID) ?? [];

  const remove = async () => {
    if (!liveExpense) return;
    setDeleting(true);
    try {
      await deleteExpense(liveExpense.id);
      toast("Expense deleted", "success");
      setConfirmOpen(false);
      onClose();
    } catch {
      toast("Could not delete the expense", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Sheet
        open={liveExpense !== null}
        onClose={onClose}
        title={liveExpense?.title?.trim() || category?.name || "Expense"}
        footer={
          liveExpense ? (
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="ghost"
                onClick={() => {
                  onClose();
                  openEditExpense({ expense: liveExpense });
                }}
                className="h-12 w-full"
              >
                <EditIcon className="h-4 w-4" /> Edit
              </Button>
              <Button
                variant="danger"
                onClick={() => setConfirmOpen(true)}
                className="h-12 w-full"
              >
                <TrashIcon className="h-4 w-4" /> Delete
              </Button>
            </div>
          ) : null
        }
      >
        {liveExpense && (
          <div className="space-y-4">
            <Card className="text-center">
              <p className="text-xs font-semibold text-foreground/55">
                {category?.name ?? "Uncategorised"} · {formatDate(liveExpense.date)}
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">
                {formatMoney(liveExpense.amount, currency)}
              </p>
              {isShared && selfSplit && (
                <p className="mt-1 text-sm text-foreground/55">
                  Your share: <strong>{formatMoney(selfSplit.owedAmount, currency)}</strong>
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {isShared ? <Badge tone="brand">Shared</Badge> : <Badge>Personal</Badge>}
                {group && <Badge tone="neutral">{group.name}</Badge>}
                {account && (
                  <Badge tone="neutral" className="gap-1.5">
                    <Illustration name={account.icon} size={16} />
                    {account.name}
                  </Badge>
                )}
              </div>
            </Card>

            {liveExpense.note && (
              <Card>
                <p className="text-xs font-semibold uppercase tracking-wide text-foreground/45">
                  Note
                </p>
                <p className="mt-1 text-sm text-foreground/80 whitespace-pre-wrap">
                  {liveExpense.note}
                </p>
              </Card>
            )}

            {isShared && (
              <>
                <Card className="space-y-3">
                  <p className="text-sm text-foreground/70">
                    <strong>{resolveName(liveExpense.payerId)}</strong> paid{" "}
                    <strong>{formatMoney(liveExpense.amount, currency)}</strong>
                  </p>
                  <div className="space-y-2">
                    {liveExpense.splits.map((split) => {
                      const label =
                        split.personId === SELF_ID ? "You" : resolveName(split.personId);
                      return (
                        <div key={split.personId} className="flex items-center gap-3">
                          <Avatar
                            name={
                              split.personId === SELF_ID
                                ? profile?.name ?? "You"
                                : resolveName(split.personId)
                            }
                            size={34}
                          />
                          <span className="flex-1 text-sm">{label}</span>
                          <MoneyText
                            amount={split.owedAmount}
                            currency={currency}
                            className="text-sm font-medium"
                          />
                          {split.personId === liveExpense.payerId && (
                            <Badge tone="brand">paid</Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <div>
                  <SectionTitle title="Settlement" />
                  <Card className="space-y-3">
                    {payerIsSelf ? (
                      others.length === 0 ? (
                        <p className="text-sm text-foreground/60">
                          No other participants to settle with.
                        </p>
                      ) : (
                        others.map((split) => {
                          const net = ledger.get(split.personId) ?? 0;
                          return (
                            <div key={split.personId} className="flex items-center gap-3">
                              <Avatar name={resolveName(split.personId)} size={34} />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">
                                  {resolveName(split.personId)}
                                </p>
                                <p className="text-xs text-foreground/50">
                                  {net >= 0 ? "owes you" : "you owe"}{" "}
                                  {formatMoney(Math.abs(net), currency)}
                                </p>
                              </div>
                              {net > 0 && (
                                <Button
                                  size="sm"
                                  variant="soft"
                                  onClick={() =>
                                    setPreset({
                                      personId: split.personId,
                                      direction: "theyOwe",
                                      amount: net,
                                    })
                                  }
                                >
                                  Settle
                                </Button>
                              )}
                            </div>
                          );
                        })
                      )
                    ) : liveExpense.participantIds.includes(SELF_ID) ? (
                      (() => {
                        const netWithPayer = ledger.get(liveExpense.payerId) ?? 0;
                        const amountOwed = netWithPayer < 0 ? Math.abs(netWithPayer) : 0;
                        return (
                          <div className="flex items-center gap-3">
                            <Avatar name={resolveName(liveExpense.payerId)} size={34} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {amountOwed > 0
                                  ? `You owe ${resolveName(liveExpense.payerId)}`
                                  : `Settled with ${resolveName(liveExpense.payerId)}`}
                              </p>
                              <p className="text-xs text-foreground/50">
                                Your share{" "}
                                {formatMoney(selfSplit?.owedAmount ?? 0, currency)}
                              </p>
                            </div>
                            {amountOwed > 0 && (
                              <Button
                                size="sm"
                                variant="soft"
                                onClick={() =>
                                  setPreset({
                                    personId: liveExpense.payerId,
                                    direction: "iOwe",
                                    amount: amountOwed,
                                  })
                                }
                              >
                                Settle
                              </Button>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <p className="text-sm text-foreground/60">
                        You are not part of this expense.
                      </p>
                    )}
                  </Card>
                </div>
              </>
            )}
          </div>
        )}
      </Sheet>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete expense?"
        confirmLabel="Delete expense"
        loading={deleting}
        onConfirm={remove}
      >
        <p className="text-sm text-foreground/70">
          This permanently removes the expense. Any shared balances will recalculate
          automatically.
        </p>
      </ConfirmDialog>

      <SettlementSheet
        open={preset !== null}
        onClose={() => setPreset(null)}
        preset={preset ?? undefined}
        groupId={liveExpense?.groupId}
      />
    </>
  );
}
