"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar, Badge, Button, EmptyState } from "@/components/ui";
import { ChevronRightIcon, PlusIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { useToast } from "@/components/toast";
import { ConfirmDialog } from "@/components/clay";
import { friendlyError } from "@/lib/errors";
import { formatMoney, formatDate } from "@/lib/format";

type CreditTab = "given" | "received";

export default function CreditsPage() {
  const { profile } = useAuth();
  const { credits, settleCredit, deleteCredit, resolveName } = useData();
  const { toast } = useToast();
  const [tab, setTab] = useState<CreditTab>("given");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const currency = profile?.currency ?? "PKR";

  const given = credits.filter((c) => c.type === "given");
  const received = credits.filter((c) => c.type === "received");
  const rows = tab === "given" ? given : received;
  const openCount = rows.filter((c) => c.status !== "settled").length;
  const total = rows.reduce((sum, c) => sum + (c.amount - c.settledAmount), 0);
  const title = tab === "given" ? "Credits given" : "Credits received";

  const settle = async (id: string) => {
    const credit = credits.find((c) => c.id === id);
    if (!credit) return;
    const remaining = credit.amount - credit.settledAmount;
    try {
      await settleCredit(id, remaining);
      toast("Credit marked as settled", "success");
    } catch (error) {
      toast(friendlyError(error), "error");
    }
  };

  const remove = async () => {
    if (!confirmDeleteId) return;
    try {
      await deleteCredit(confirmDeleteId);
      toast("Credit removed", "success");
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="credits-page space-y-5">
      <PageHeader
        title={title}
        subtitle={
          tab === "given"
            ? "Money you lent — people who owe you"
            : "Money you borrowed — people you owe"
        }
        back="/dashboard"
        actions={
          <Link
            href="/credits/new"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand"
            aria-label="Add credit"
          >
            <PlusIcon className="h-5 w-5" />
          </Link>
        }
      />
      <div className="credits-tabs" role="tablist" aria-label="Credit view">
        {(["given", "received"] as CreditTab[]).map((value) => {
          const label = value === "given" ? "They owe me" : "I owe them";
          const count = value === "given" ? given.length : received.length;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={tab === value ? "is-active" : ""}
            >
              {tab === value && (
                <motion.span
                  layoutId="credit-tab-active"
                  className="credit-tab-active"
                  transition={{ type: "spring", stiffness: 500, damping: 36 }}
                />
              )}
              {label} <span className="text-[11px] opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      <section className={`credits-summary balance-summary-${tab}`}>
        <div>
          <p>
            {tab === "given" ? "Total outstanding lent" : "Total outstanding borrowed"}
          </p>
          <strong>{formatMoney(Math.abs(total), currency)}</strong>
          <small>
            {`${openCount} open · ${rows.length} total ${
              tab === "given" ? "lent" : "borrowed"
            }`}
          </small>
        </div>
        <span className="balance-summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d={tab === "received" ? "M7 7l10 10M17 7v10H7" : "M7 17 17 7M7 7h10v10"} />
          </svg>
        </span>
      </section>

      <h2 className="credits-section-label">
        {tab === "given" ? "People who owe you" : "People you owe"}
      </h2>

      {rows.length === 0 ? (
        <EmptyState
          title={tab === "given" ? "No credits given yet" : "No credits received yet"}
          description={
            tab === "given"
              ? "Record money you lent to a friend so you can track repayment."
              : "Record money you borrowed from a friend so you can track repayment."
          }
          action={
            <Link
              href="/credits/new"
              className="inline-flex h-11 items-center rounded-[20px] bg-brand px-5 text-sm font-semibold text-brand-foreground"
            >
              Add credit
            </Link>
          }
        />
      ) : (
        <div className="credits-list">
          {rows.map((credit) => {
            const name = resolveName(credit.personId);
            const remaining = credit.amount - credit.settledAmount;
            const settledPct =
              credit.amount > 0 ? (credit.settledAmount / credit.amount) * 100 : 0;
            return (
              <article
                key={credit.id}
                className="balance-person-row"
                style={{ animationDelay: `${Math.min(rows.indexOf(credit), 7) * 40}ms` }}
              >
                <Avatar name={name} size={46} />
                <div className="balance-person-main flex-1 min-w-0">
                  <p className="font-semibold truncate">{name}</p>
                  <p className="text-xs text-foreground/50 truncate">
                    {formatDate(credit.date)} · {credit.note ?? "No note"}
                  </p>
                  {credit.status === "partially-settled" && (
                    <div className="mt-1 w-full bg-surface-muted rounded-[6px] h-2 overflow-hidden">
                      <div
                        className="h-full bg-brand"
                        style={{ width: `${Math.min(settledPct, 100)}%` }}
                      />
                    </div>
                  )}
                </div>
                <div className="balance-person-actions flex flex-col gap-2">
                  <strong className={tab === "received" ? "negative" : "positive"}>
                    {formatMoney(remaining, currency)}
                  </strong>
                  {credit.status !== "settled" && (
                    <button
                      type="button"
                      aria-label={`Settle ${remaining} with ${name}`}
                      onClick={() => settle(credit.id)}
                      className="text-xs font-semibold text-brand hover:bg-brand/10 rounded-[20px] px-3 py-1.5 transition"
                    >
                      Record settled
                    </button>
                  )}
                  {credit.status === "settled" && (
                    <span className="text-xs text-foreground/40">Settled</span>
                  )}
                  <button
                    type="button"
                    aria-label={`Remove credit for ${name}`}
                    onClick={() => setConfirmDeleteId(credit.id)}
                    className="text-xs font-semibold text-negative hover:bg-negative/10 rounded-[20px] px-3 py-1.5 transition"
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        title="Remove credit?"
        confirmLabel="Remove"
        onConfirm={remove}
      >
        <p className="text-sm text-foreground/70">
          This credit record will be permanently removed and your balances will update.
        </p>
      </ConfirmDialog>
    </div>
  );
}
