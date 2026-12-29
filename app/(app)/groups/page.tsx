"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, Card, Chip, EmptyState, MoneyText } from "@/components/ui";
import { ChevronRightIcon, PlusIcon } from "@/components/icons";
import { Illustration } from "@/components/illustrations";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { computeGroupBalances } from "@/lib/balances";
import { formatMoney } from "@/lib/format";

export default function GroupsPage() {
  const { profile } = useAuth();
  const { groups, expenses, settlements } = useData();
  const [showArchived, setShowArchived] = useState(false);
  const currency = profile?.currency ?? "PKR";

  const archivedCount = groups.filter((g) => g.archived).length;
  const activeCount = groups.length - archivedCount;

  const rows = useMemo(
    () =>
      groups
        .filter((g) => (showArchived ? g.archived : !g.archived))
        .map((group) => {
          const groupExpenses = expenses.filter((e) => e.groupId === group.id);
          const total = groupExpenses.reduce((acc, e) => acc + e.amount, 0);
          const balance = computeGroupBalances(expenses, settlements, group.id);
          return { group, total, count: groupExpenses.length, balance };
        }),
    [groups, expenses, settlements, showArchived]
  );

  return (
    <div className="groups-page space-y-4">
      <PageHeader
        title="Groups"
        subtitle={`${activeCount} active group${activeCount === 1 ? "" : "s"}`}
        back="/dashboard"
        actions={
          <Link
            href="/groups/new"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand"
            aria-label="New group"
          >
            <PlusIcon className="h-5 w-5" />
          </Link>
        }
      />

      {archivedCount > 0 && (
        <div className="flex gap-2">
          <Chip active={!showArchived} onClick={() => setShowArchived(false)}>
            Active ({activeCount})
          </Chip>
          <Chip active={showArchived} onClick={() => setShowArchived(true)}>
            Archived ({archivedCount})
          </Chip>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={<Illustration name="group" size={40} />}
          title={showArchived ? "No archived groups" : "No groups yet"}
          description={
            showArchived
              ? "Archived groups will appear here so you can restore them anytime."
              : "Create a group like Friends, Office Team or a trip to split shared expenses."
          }
          action={
            !showArchived ? (
              <Link
                href="/groups/new"
                className="inline-flex h-11 items-center rounded-[20px] bg-brand px-5 text-sm font-semibold text-brand-foreground"
              >
                Create a group
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {rows.map(({ group, total, count, balance }) => (
            <Link key={group.id} href={`/groups/detail?id=${group.id}`} className="block">
              <Card className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[20px] bg-brand/10">
                  <Illustration name="group" size={28} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold">{group.name}</p>
                    {group.archived && <Badge tone="neutral">Archived</Badge>}
                  </div>
                  <p className="truncate text-xs text-foreground/50">
                    {group.memberIds.length} member
                    {group.memberIds.length === 1 ? "" : "s"} · {count} expense
                    {count === 1 ? "" : "s"} · {formatMoney(total, currency)}
                  </p>
                  {balance.net !== 0 && (
                    <p className="mt-0.5 text-xs">
                      <span className="text-foreground/50">
                        {balance.net > 0 ? "You are owed " : "You owe "}
                      </span>
                      <MoneyText
                        amount={Math.abs(balance.net)}
                        currency={currency}
                        className="text-xs font-semibold"
                      />
                    </p>
                  )}
                </div>
                <ChevronRightIcon className="h-5 w-5 text-foreground/30" />
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
