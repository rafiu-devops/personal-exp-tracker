"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  FormField,
  Sheet,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/clay";
import { AmountField } from "@/components/clay/extended";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { QuickCreditSheet } from "@/components/credits/quick-credit-sheet";
import { SettlementSheet, type SettlementPreset } from "@/components/settlement/settlement-sheet";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";
import { computeSelfBalances } from "@/lib/balances";
import { formatDate, formatMoney } from "@/lib/format";
import type { Credit, CreditType } from "@/lib/types";

type StatusFilter = "open" | "partial" | "settled" | "all";

interface CreditDirectionPageProps {
  direction: CreditType;
}

export function CreditDirectionPage({ direction }: CreditDirectionPageProps) {
  const isOwedToYou = direction === "given";
  const { profile } = useAuth();
  const {
    credits,
    expenses,
    settlements,
    resolveName,
    settleCredit,
    deleteCredit,
  } = useData();
  const { toast } = useToast();
  const currency = profile?.currency ?? "PKR";

  const [filter, setFilter] = useState<StatusFilter>("open");
  const [addOpen, setAddOpen] = useState(false);
  const [settlePreset, setSettlePreset] = useState<SettlementPreset | null>(null);

  const [paymentTarget, setPaymentTarget] = useState<Credit | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paying, setPaying] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const directionCredits = useMemo(
    () => credits.filter((c) => c.type === direction),
    [credits, direction]
  );

  const sharedBalances = useMemo(
    () =>
      computeSelfBalances(expenses, settlements).byPerson.filter((b) =>
        isOwedToYou ? b.net > 0 : b.net < 0
      ),
    [expenses, settlements, isOwedToYou]
  );

  const totalOutstanding = directionCredits.reduce(
    (sum, c) => sum + Math.max(0, c.amount - (c.settledAmount ?? 0)),
    0
  );
  const totalShared = sharedBalances.reduce((sum, b) => sum + Math.abs(b.net), 0);
  const grandTotal = totalOutstanding + totalShared;

  const openCount = directionCredits.filter((c) => c.status === "outstanding").length;
  const partialCount = directionCredits.filter((c) => c.status === "partially-settled").length;
  const settledCount = directionCredits.filter((c) => c.status === "settled").length;

  const visibleCredits = useMemo(() => {
    if (filter === "all") return directionCredits;
    if (filter === "open") {
      return directionCredits.filter((c) => c.status !== "settled");
    }
    if (filter === "partial") {
      return directionCredits.filter((c) => c.status === "partially-settled");
    }
    return directionCredits.filter((c) => c.status === "settled");
  }, [directionCredits, filter]);

  const openPayment = (credit: Credit) => {
    const remaining = Math.max(0, credit.amount - (credit.settledAmount ?? 0));
    setPaymentTarget(credit);
    setPaymentAmount(String(remaining));
  };

  const submitPayment = async () => {
    if (!paymentTarget) return;
    const remaining = Math.max(0, paymentTarget.amount - (paymentTarget.settledAmount ?? 0));
    const value = Math.round(Number(paymentAmount));
    if (!Number.isFinite(value) || value <= 0) {
      toast("Enter a payment amount greater than 0", "error");
      return;
    }
    if (value > remaining) {
      toast(`Amount cannot exceed ${formatMoney(remaining, currency)}`, "error");
      return;
    }
    setPaying(true);
    try {
      await settleCredit(paymentTarget.id, value);
      toast(
        value >= remaining ? "Marked as fully settled" : "Partial payment recorded",
        "success"
      );
      setPaymentTarget(null);
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setPaying(false);
    }
  };

  const remind = async (name: string, amount: number) => {
    const message = `Hi ${name}, just a friendly reminder about ${formatMoney(amount, currency)} you owe me. Thanks!`;
    try {
      if (navigator.share) {
        await navigator.share({ text: message });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(message);
        toast("Reminder copied to clipboard", "success");
      }
    } catch {
      // Share cancelled.
    }
  };

  const remove = async () => {
    if (!confirmDeleteId) return;
    try {
      await deleteCredit(confirmDeleteId);
      toast("Entry removed", "success");
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 pb-28">
      <PageHeader
        title={isOwedToYou ? "Owed to you" : "You owe"}
        subtitle={
          isOwedToYou
            ? "Track money people owe you & record repayments"
            : "Track money you owe others & record payments"
        }
        back="/dashboard"
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            aria-label={isOwedToYou ? "Add owed to you" : "Add you owe"}
            className="flex h-10 w-10 items-center justify-center rounded-[16px] bg-brand/10 text-brand"
          >
            <PlusIcon className="h-5 w-5" />
          </button>
        }
      />

      {/* Summary card */}
      <section className={`credits-summary balance-summary-${isOwedToYou ? "given" : "received"}`}>
        <div>
          <p>{isOwedToYou ? "Total owed to you" : "Total you owe"}</p>
          <strong>{formatMoney(grandTotal, currency)}</strong>
          <small>
            {`${openCount + partialCount} open · ${settledCount} settled`}
          </small>
        </div>
        <span className="balance-summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d={isOwedToYou ? "M7 17 17 7M7 7h10v10" : "M7 7l10 10M17 7v10H7"} />
          </svg>
        </span>
      </section>

      {/* Scenario actions row */}
      <div className="grid grid-cols-2 gap-3">
        <Button onClick={() => setAddOpen(true)} className="w-full">
          <PlusIcon className="h-4 w-4" />
          {isOwedToYou ? "Add owed to you" : "Add you owe"}
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            setSettlePreset({
              direction: isOwedToYou ? "theyOwe" : "iOwe",
            })
          }
          className="w-full"
        >
          Settle payment
        </Button>
      </div>

      {/* Shared expense balances (if any) */}
      {sharedBalances.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-extrabold uppercase tracking-[1px] text-foreground/55">
              From shared expenses
            </h2>
            <Link href="/balances" className="text-xs font-semibold text-brand">
              View all
            </Link>
          </div>
          <div className="space-y-2">
            {sharedBalances.map((row) => {
              const name = resolveName(row.personId);
              const amount = Math.abs(row.net);
              return (
                <Card key={row.personId} className="flex items-center gap-3 p-3.5">
                  <Avatar name={name} size={42} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">{name}</p>
                    <p className="text-xs text-foreground/55">
                      {isOwedToYou ? "Owes you from splits" : "You owe from splits"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={
                        isOwedToYou
                          ? "font-semibold text-positive tabular-nums"
                          : "font-semibold text-negative tabular-nums"
                      }
                    >
                      {formatMoney(amount, currency)}
                    </span>
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() =>
                        setSettlePreset({
                          personId: row.personId,
                          direction: isOwedToYou ? "theyOwe" : "iOwe",
                          amount,
                        })
                      }
                    >
                      Settle
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        <Chip active={filter === "open"} onClick={() => setFilter("open")}>
          Open ({openCount + partialCount})
        </Chip>
        <Chip active={filter === "partial"} onClick={() => setFilter("partial")}>
          Partial ({partialCount})
        </Chip>
        <Chip active={filter === "settled"} onClick={() => setFilter("settled")}>
          Settled ({settledCount})
        </Chip>
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>
          All ({directionCredits.length})
        </Chip>
      </div>

      {/* Entries list */}
      {visibleCredits.length === 0 ? (
        <EmptyState
          title={
            isOwedToYou ? "No entries in Owed to you" : "No entries in You owe"
          }
          description={
            isOwedToYou
              ? "Add money you lent or paid for someone so you can record full or partial repayments."
              : "Add money you borrowed or owe someone so you can track and make payments."
          }
          action={
            <Button onClick={() => setAddOpen(true)}>
              <PlusIcon className="h-4 w-4" />
              {isOwedToYou ? "Add owed to you" : "Add you owe"}
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visibleCredits.map((credit) => {
            const name = resolveName(credit.personId);
            const settled = credit.settledAmount ?? 0;
            const remaining = Math.max(0, credit.amount - settled);
            const pct = credit.amount > 0 ? Math.min(100, (settled / credit.amount) * 100) : 0;

            return (
              <Card key={credit.id} className="space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={name} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold text-foreground">{name}</p>
                      <Badge
                        tone={
                          credit.status === "settled"
                            ? "positive"
                            : credit.status === "partially-settled"
                              ? "brand"
                              : "neutral"
                        }
                      >
                        {credit.status === "settled"
                          ? "Settled"
                          : credit.status === "partially-settled"
                            ? "Partial"
                            : "Open"}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-foreground/55">
                      {formatDate(credit.date)}
                      {credit.note?.trim() ? ` · ${credit.note.trim()}` : ""}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={
                        isOwedToYou
                          ? "font-semibold text-positive tabular-nums"
                          : "font-semibold text-negative tabular-nums"
                      }
                    >
                      {formatMoney(remaining, currency)}
                    </p>
                    {settled > 0 && (
                      <p className="text-[11px] text-foreground/50">
                        of {formatMoney(credit.amount, currency)}
                      </p>
                    )}
                  </div>
                </div>

                {credit.status === "partially-settled" && (
                  <div className="h-2 w-full overflow-hidden rounded-[6px] bg-surface-muted">
                    <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {credit.status !== "settled" && (
                    <Button size="sm" variant="soft" onClick={() => openPayment(credit)}>
                      {isOwedToYou ? "Record received" : "Record payment"}
                    </Button>
                  )}
                  {isOwedToYou && credit.status !== "settled" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void remind(name, remaining)}
                    >
                      Remind
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(credit.id)}
                    aria-label={`Remove entry for ${name}`}
                    className="ml-auto flex h-9 w-9 items-center justify-center rounded-[14px] text-negative transition hover:bg-negative/10"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add credit sheet */}
      <QuickCreditSheet
        open={addOpen}
        type={direction}
        onClose={() => setAddOpen(false)}
      />

      {/* Partial / full payment sheet */}
      <Sheet
        open={paymentTarget !== null}
        onClose={() => setPaymentTarget(null)}
        title={isOwedToYou ? "Record payment received" : "Record payment made"}
        footer={
          <Button fullWidth loading={paying} onClick={submitPayment}>
            Save payment
          </Button>
        }
      >
        {paymentTarget && (
          <div className="space-y-4">
            <p className="text-sm text-foreground/65">
              Remaining balance with{" "}
              <strong>{resolveName(paymentTarget.personId)}</strong>:{" "}
              <strong>
                {formatMoney(
                  Math.max(0, paymentTarget.amount - (paymentTarget.settledAmount ?? 0)),
                  currency
                )}
              </strong>
            </p>
            <FormField label="Payment amount" hint="Enter a partial or full amount.">
              <AmountField label="" value={paymentAmount} onChange={setPaymentAmount} />
            </FormField>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const rem = Math.max(
                    0,
                    paymentTarget.amount - (paymentTarget.settledAmount ?? 0)
                  );
                  setPaymentAmount(String(Math.round(rem / 2)));
                }}
              >
                50%
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const rem = Math.max(
                    0,
                    paymentTarget.amount - (paymentTarget.settledAmount ?? 0)
                  );
                  setPaymentAmount(String(rem));
                }}
              >
                Full amount
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {/* Settlement sheet for shared splits */}
      <SettlementSheet
        open={settlePreset !== null}
        onClose={() => setSettlePreset(null)}
        preset={settlePreset ?? undefined}
      />

      {/* Confirm delete */}
      <ConfirmDialog
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        title="Remove entry?"
        confirmLabel="Remove"
        onConfirm={remove}
      >
        <p className="text-sm text-foreground/70">
          This record will be removed and your balances will recalculate automatically.
        </p>
      </ConfirmDialog>
    </div>
  );
}
