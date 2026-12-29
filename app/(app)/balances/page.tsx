"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar, EmptyState, SectionTitle } from "@/components/ui";
import { SettlementSheet, type SettlementPreset } from "@/components/settlement/settlement-sheet";
import { ChevronRightIcon } from "@/components/icons";
import { useData } from "@/lib/data-context";
import { computeSelfBalances } from "@/lib/balances";
import { formatMoney, formatDate } from "@/lib/format";
import { useAuth } from "@/lib/auth-context";

export default function BalancesPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const { expenses, settlements, credits, resolveName } = useData();
  const balances = useMemo(
    () => computeSelfBalances(expenses, settlements, credits),
    [expenses, settlements, credits]
  );
  const [preset, setPreset] = useState<SettlementPreset | null>(null);
  const currency = profile?.currency ?? "PKR";

  const remind = async (name: string, amount: number) => {
    const message = `Hi ${name}, just a reminder about ${formatMoney(amount, currency)} you owe me. Thanks!`;
    try {
      if (navigator.share) await navigator.share({ text: message });
      else if (navigator.clipboard) await navigator.clipboard.writeText(message);
    } catch { /* Share was cancelled or unavailable. */ }
  };

  return (
    <div className="balances-page">
      <PageHeader
        title="Balances"
        subtitle="Your money position across people"
        back="/dashboard"
      />
      <section className={`balances-summary balance-summary-net`}>
        <div>
          <p>Net balance</p>
          <strong>{formatSignedMoney(balances.net, currency)}</strong>
          <small>
            {balances.net > 0 ? "You are in credit" : balances.net < 0 ? "You are in debt" : "All settled up"}
          </small>
        </div>
        <span className="balance-summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M7 17 17 7M7 7h10v10" />
          </svg>
        </span>
      </section>

      <div className="flex items-center justify-between gap-3 mb-2">
        <SectionTitle title="By person" className="balances-section-label" />
        <Link
          href="/credits"
          className="text-xs font-semibold text-brand hover:bg-brand/10 rounded-[20px] px-3 py-1.5 transition"
        >
          Manage credits
        </Link>
      </div>

      {balances.byPerson.length === 0 ? (
        <EmptyState
          title="No balances yet"
          description="Shared expenses and credits will appear here."
          action={
            <Link href="/credits/new" className="inline-flex h-11 items-center rounded-[20px] bg-brand px-5 text-sm font-semibold text-brand-foreground">
              Add credit
            </Link>
          }
        />
      ) : (
        <div className="balances-list">
          {balances.byPerson.map((row, index) => {
            const name = resolveName(row.personId);
            const amount = Math.abs(row.net);
            const latest = expenses
              .filter((expense) => expense.kind === "shared" && (expense.payerId === row.personId || expense.participantIds.includes(row.personId)))
              .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
            return (
              <article
                role="button"
                tabIndex={0}
                aria-label={`Settle with ${name}`}
                className="balance-person-row"
                key={row.personId}
                style={{ animationDelay: `${Math.min(index, 7) * 40}ms` }}
                onClick={() =>
                  setPreset({
                    personId: row.personId,
                    direction: row.net < 0 ? "iOwe" : "theyOwe",
                    amount,
                  } as SettlementPreset)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ")
                    setPreset({
                      personId: row.personId,
                      direction: row.net < 0 ? "iOwe" : "theyOwe",
                      amount,
                    } as SettlementPreset);
                }}
              >
                <Avatar name={name} size={46} />
                <div className="balance-person-main">
                  <p>{name}</p>
                  <small>
                    {latest ? `${latest.title?.trim() || "Shared expense"} · ${formatDate(latest.date)}` : "Shared balance"}
                  </small>
                </div>
                <div className="balance-person-actions">
                  <strong className={row.net < 0 ? "negative" : "positive"}>
                    {formatMoney(amount, currency)}
                  </strong>
                  {row.net > 0 && (
                    <button
                      type="button"
                      aria-label={`Remind ${name}`}
                      onClick={(event) => { event.stopPropagation(); void remind(name, amount); }}
                      className="text-xs font-semibold text-brand hover:bg-brand/10 rounded-[20px] px-3 py-1 transition"
                    >
                      Remind
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <button
        type="button"
        className="balances-settle-button"
        onClick={() => {
          const first = balances.byPerson[0];
          if (first) {
            setPreset({
              personId: first.personId,
              direction: first.net < 0 ? "iOwe" : "theyOwe",
              amount: Math.abs(first.net),
            });
          } else {
            router.push("/credits");
          }
        }}
      >
        Settle up
      </button>
      <SettlementSheet open={preset !== null} onClose={() => setPreset(null)} preset={preset ?? undefined} />
    </div>
  );
}

function formatSignedMoney(amount: number, currency: string): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return `${sign}${formatMoney(Math.abs(amount), currency)}`;
}
