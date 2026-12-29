"use client";

import { useMemo, useCallback, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  FormField,
  Input,
  Label,
  SectionTitle,
  Select,
  Sheet,
  Textarea,
} from "@/components/ui";
import {
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  PlusIcon,
  TransferIcon,
  TrashIcon,
} from "@/components/icons";
import { Illustration } from "@/components/illustrations";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { useBalanceVisibility } from "@/lib/balance-visibility";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";
import {
  ACCOUNT_TYPES,
  ACCOUNT_COLOR_CHOICES,
  DEFAULT_ACCOUNTS,
  accountTypeMeta,
  computeAccountBalances,
  totalAccountBalance,
} from "@/lib/accounts";
import { formatDate, formatMoney, todayISO } from "@/lib/format";
import {
  ACCOUNT_ICON_OPTIONS,
  resolveIllustrationName,
} from "@/lib/illustrations";
import type { Account, AccountType } from "@/lib/types";
import { ConfirmDialog } from "@/components/clay";
import { DatePicker } from "@/components/clay/extended";


export default function AccountsPage() {
  const { profile } = useAuth();
  const {
    accounts,
    expenses,
    settlements,
    credits,
    incomes,
    transfers,
    addAccount,
    updateAccount,
    deleteAccount,
    addIncome,
    addTransfer,
    deleteTransfer,
  } = useData();
  const { hidden, toggle } = useBalanceVisibility();
  const { toast } = useToast();
  const currency = profile?.currency ?? "PKR";

  const balances = useMemo(
    () => computeAccountBalances(accounts, expenses, settlements, incomes, transfers, credits),
    [accounts, expenses, settlements, incomes, transfers, credits]
  );
  const balanceById = useMemo(
    () => new Map(balances.map((b) => [b.accountId, b])),
    [balances]
  );
  const netWorth = useMemo(() => totalAccountBalance(balances), [balances]);

  const accountById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const accountName = useCallback(
    (id: string) => accountById.get(id)?.name ?? "Account",
    [accountById]
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("cash");
  const [opening, setOpening] = useState("0");
  const [icon, setIcon] = useState<string>(ACCOUNT_ICON_OPTIONS[0].name);
  const [color, setColor] = useState(ACCOUNT_TYPES[0].color);
  const [saving, setSaving] = useState(false);

  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = detailId ? accounts.find((a) => a.id === detailId) ?? null : null;
  const [confirm, setConfirm] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [confirmTransferId, setConfirmTransferId] = useState<string | null>(null);

  const [incomeOpen, setIncomeOpen] = useState(false);
  const [incomeAccountId, setIncomeAccountId] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeDate, setIncomeDate] = useState(todayISO());
  const [incomeNote, setIncomeNote] = useState("");
  const [savingIncome, setSavingIncome] = useState(false);

  const [transferOpen, setTransferOpen] = useState(false);
  const [transferFrom, setTransferFrom] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDate, setTransferDate] = useState(todayISO());
  const [transferNote, setTransferNote] = useState("");
  const [savingTransfer, setSavingTransfer] = useState(false);

  const openNew = () => {
    setEditing(null);
    setName("");
    setType("cash");
    setOpening("0");
    setIcon(ACCOUNT_ICON_OPTIONS[0].name);
    setColor(ACCOUNT_TYPES[0].color);
    setFormOpen(true);
  };

  const openEdit = (account: Account) => {
    setEditing(account);
    setName(account.name);
    setType(account.type);
    setOpening(String(account.openingBalance));
    setIcon(resolveIllustrationName(account.icon));
    setColor(account.color);
    setFormOpen(true);
  };

  const chooseType = (next: AccountType) => {
    setType(next);
    const meta = accountTypeMeta(next);
    if (!editing) {
      setIcon(meta.icon);
      setColor(meta.color);
    }
  };

  const saveAccount = async () => {
    if (!name.trim()) {
      toast("Enter an account name", "error");
      return;
    }
    setSaving(true);
    try {
      const values = {
        name: name.trim(),
        type,
        openingBalance: Math.round(Number(opening) || 0),
        icon,
        color,
      };
      if (editing) {
        await updateAccount(editing.id, values);
        toast("Account updated", "success");
      } else {
        await addAccount(values);
        toast("Account added", "success");
      }
      setFormOpen(false);
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSaving(false);
    }
  };

  const setUpDefaults = async () => {
    setSaving(true);
    try {
      for (const account of DEFAULT_ACCOUNTS) {
        await addAccount({
          name: account.name,
          type: account.type,
          openingBalance: account.openingBalance,
          icon: account.icon,
          color: account.color,
        });
      }
      toast("Default accounts created", "success");
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSaving(false);
    }
  };

  const openTransfer = (fromAccountId?: string) => {
    const source = fromAccountId || accounts[0]?.id || "";
    const target = accounts.find((a) => a.id !== source)?.id || source;
    setTransferFrom(source);
    setTransferTo(target);
    setTransferAmount("");
    setTransferDate(todayISO());
    setTransferNote("");
    setTransferOpen(true);
  };

  const saveTransfer = async () => {
    const amount = Math.round(Number(transferAmount));
    if (!transferFrom || !transferTo) {
      toast("Choose both accounts", "error");
      return;
    }
    if (transferFrom === transferTo) {
      toast("Source and destination must be different", "error");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast("Enter an amount greater than 0", "error");
      return;
    }
    setSavingTransfer(true);
    try {
      await addTransfer({
        fromAccountId: transferFrom,
        toAccountId: transferTo,
        amount,
        date: transferDate,
        note: transferNote,
      });
      toast("Transfer done", "success");
      setTransferOpen(false);
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSavingTransfer(false);
    }
  };

  const removeAccount = async () => {
    if (!confirm) return;
    setDeleting(true);
    try {
      await deleteAccount(confirm.id);
      toast("Account removed", "success");
      setConfirm(null);
      setDetailId(null);
    } catch {
      toast("Could not remove the account", "error");
    } finally {
      setDeleting(false);
    }
  };

  const openIncome = (accountId?: string) => {
    setIncomeAccountId(accountId || accounts[0]?.id || "");
    setIncomeAmount("");
    setIncomeDate(todayISO());
    setIncomeNote("");
    setIncomeOpen(true);
  };

  const saveIncome = async () => {
    const amount = Math.round(Number(incomeAmount));
    if (!incomeAccountId) {
      toast("Choose an account", "error");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast("Enter an amount greater than 0", "error");
      return;
    }
    setSavingIncome(true);
    try {
      await addIncome({
        accountId: incomeAccountId,
        amount,
        date: incomeDate,
        note: incomeNote,
      });
      toast("Income added", "success");
      setIncomeOpen(false);
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSavingIncome(false);
    }
  };

  const confirmDeleteTransfer = async () => {
    if (!confirmTransferId) return;
    try {
      await deleteTransfer(confirmTransferId);
      toast("Transfer removed", "success");
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setConfirmTransferId(null);
    }
  };

  const detailActivity = useMemo(() => {
    if (!detail) return [];
    const rows: Array<{
      key: string;
      date: string;
      label: string;
      amount: number;
      tone?: "positive" | "negative" | "neutral";
    }> = [];
    for (const income of incomes) {
      if (income.accountId !== detail.id) continue;
      rows.push({
        key: `i-${income.id}`,
        date: income.date,
        label: income.note?.trim() || "Income",
        amount: income.amount,
      });
    }
    for (const expense of expenses) {
      if (expense.accountId !== detail.id || expense.payerId !== "self") continue;
      rows.push({
        key: `e-${expense.id}`,
        date: expense.date,
        label: expense.title,
        amount: -expense.amount,
      });
    }
    for (const settlement of settlements) {
      if (settlement.accountId !== detail.id) continue;
      const delta =
        settlement.toPersonId === "self"
          ? settlement.amount
          : settlement.fromPersonId === "self"
            ? -settlement.amount
            : 0;
      if (delta === 0) continue;
      rows.push({
        key: `s-${settlement.id}`,
        date: settlement.date,
        label: settlement.note?.trim() || "Settlement",
        amount: delta,
      });
    }
    for (const transfer of transfers) {
      if (transfer.fromAccountId === detail.id) {
        rows.push({
          key: `tf-${transfer.id}`,
          date: transfer.date,
          label: `Transfer out to ${accountName(transfer.toAccountId)}`,
          amount: -transfer.amount,
          tone: "neutral",
        });
      } else if (transfer.toAccountId === detail.id) {
        rows.push({
          key: `tf-${transfer.id}`,
          date: transfer.date,
          label: `Transfer in from ${accountName(transfer.fromAccountId)}`,
          amount: transfer.amount,
          tone: "neutral",
        });
      }
    }
    for (const credit of credits) {
      if (credit.accountId !== detail.id) continue;
      const settled = Math.max(0, credit.settledAmount ?? 0);
      if (credit.type === "given") {
        rows.push({
          key: `cg-${credit.id}`,
          date: credit.date,
          label: credit.note?.trim() || "Credit lent",
          amount: -credit.amount,
        });
        if (settled > 0) {
          rows.push({
            key: `cgs-${credit.id}`,
            date: credit.date,
            label: "Credit repaid",
            amount: settled,
          });
        }
      } else {
        rows.push({
          key: `cr-${credit.id}`,
          date: credit.date,
          label: credit.note?.trim() || "Credit borrowed",
          amount: credit.amount,
        });
        if (settled > 0) {
          rows.push({
            key: `crs-${credit.id}`,
            date: credit.date,
            label: "Credit repaid",
            amount: -settled,
          });
        }
      }
    }
    return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [detail, incomes, expenses, settlements, transfers, credits, accountName]);

  return (
    <div className="accounts-page space-y-5">
      <PageHeader
        title="Accounts"
        subtitle="Cash, wallet, savings & cards"
        back="/dashboard"
        actions={
          <div className="flex items-center gap-2">
            {accounts.length > 1 && (
              <button
                type="button"
                onClick={() => openTransfer()}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-foreground/70"
                aria-label="Transfer between accounts"
              >
                <TransferIcon className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={openNew}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand"
              aria-label="Add account"
            >
              <PlusIcon className="h-5 w-5" />
            </button>
          </div>
        }
      />

      <Card className="accounts-total-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm/relaxed opacity-80">Total balance</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {hidden ? "••••••" : formatMoney(netWorth, currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={hidden ? "Show balances" : "Hide balances"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface/15 transition hover:bg-surface/25 active:scale-95"
          >
            {hidden ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
          </button>
        </div>
      </Card>

      {accounts.length === 0 ? (
        <EmptyState
          icon={<Illustration name="card" size={40} />}
          title="No accounts yet"
          description="Create cash, wallet, savings and card accounts with an opening balance to track every rupee."
          action={
            <Button loading={saving} onClick={setUpDefaults}>
              Create default accounts
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {accounts.map((account) => {
            const bucket = balanceById.get(account.id);
            const meta = accountTypeMeta(account.type);
            return (
              <button
                key={account.id}
                type="button"
                onClick={() => setDetailId(account.id)}
                className="accounts-row transition-transform active:scale-[.98]"
              >
                <span
                  className="accounts-row-icon"
                  style={{ background: account.color }}
                >
                  <Illustration name={account.icon} size={24} />
                </span>
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate font-semibold">{account.name}</p>
                  <p className="truncate text-xs text-foreground/50">{meta.label}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold tabular-nums">
                    {hidden ? "••••" : formatMoney(bucket?.balance ?? 0, currency)}
                  </p>
                  <p className="text-[11px] text-foreground/45">
                    Open: {formatMoney(account.openingBalance, currency)}
                  </p>
                </div>
              </button>
            );
          })}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button variant="secondary" onClick={openNew} className="w-full">
              <PlusIcon className="h-4 w-4" /> Add account
            </Button>
            <Button variant="secondary" onClick={() => openIncome()} className="w-full">
              <PlusIcon className="h-4 w-4" /> Add income
            </Button>
          </div>
          {accounts.length > 1 && (
            <Button variant="secondary" fullWidth onClick={() => openTransfer()}>
              <TransferIcon className="h-4 w-4" /> Transfer
            </Button>
          )}
        </div>
      )}

      {/* Add / edit account */}
      <Sheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit account" : "New account"}
        footer={
          <Button fullWidth loading={saving} onClick={saveAccount}>
            {editing ? "Save changes" : "Add account"}
          </Button>
        }
      >
        <div className="space-y-4">
          <FormField label="Name">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="e.g. HBL Debit Card"
            />
          </FormField>

          <div>
            <Label>Type</Label>
            <div className="flex flex-wrap gap-2">
              {ACCOUNT_TYPES.map((meta) => (
                <Chip
                  key={meta.type}
                  active={type === meta.type}
                  onClick={() => chooseType(meta.type)}
                >
                  <Illustration name={meta.icon} size={16} />
                  {meta.label}
                </Chip>
              ))}
            </div>
          </div>

          <FormField label="Opening balance" hint="The amount in this account before tracking.">
            <Input
              type="number"
              inputMode="decimal"
              value={opening}
              onChange={(e) => setOpening(e.target.value)}
              placeholder="0"
            />
          </FormField>

          <div>
            <Label>Icon</Label>
            <div className="grid grid-cols-5 gap-2">
              {ACCOUNT_ICON_OPTIONS.map((option) => (
                <button
                  key={option.name}
                  type="button"
                  onClick={() => setIcon(option.name)}
                  title={option.label}
                  aria-label={option.label}
                  aria-pressed={icon === option.name}
                  className={
                    "flex h-10 items-center justify-center rounded-[24px] border-0 transition " +
                    (icon === option.name
                      ? "border-0 bg-brand/10"
                      : "border-0 bg-surface-muted hover:bg-surface")
                  }
                >
                  <Illustration name={option.name} size={22} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Colour</Label>
            <div className="flex flex-wrap gap-2">
              {ACCOUNT_COLOR_CHOICES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={
                    "h-8 w-8 rounded-full transition " +
                    (color === c ? "shadow-clay-inset" : "")
                  }
                  style={{ background: c }}
                  aria-label={`Colour ${c}`}
                />
              ))}
            </div>
          </div>
        </div>
      </Sheet>

      {/* Account detail */}
      <Sheet
        open={detail !== null}
        onClose={() => setDetailId(null)}
        title={detail?.name ?? ""}
        footer={
          detail ? (
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" fullWidth onClick={() => { openEdit(detail); setDetailId(null); }}>
                <EditIcon className="h-4 w-4" /> Edit
              </Button>
              <Button variant="soft" fullWidth onClick={() => { openIncome(detail.id); setDetailId(null); }}>
                <PlusIcon className="h-4 w-4" /> Income
              </Button>
              {accounts.length > 1 && (
                <Button
                  variant="soft"
                  fullWidth
                  onClick={() => {
                    openTransfer(detail.id);
                    setDetailId(null);
                  }}
                >
                  <TransferIcon className="h-4 w-4" /> Transfer
                </Button>
              )}
            </div>
          ) : null
        }
      >
        {detail && (
          <div className="space-y-4">
            <Card className="text-center">
              <p className="text-sm text-foreground/50">Current balance</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">
                {hidden ? "••••••" : formatMoney(balanceById.get(detail.id)?.balance ?? 0, currency)}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2 text-xs">
                <Badge tone="neutral">Opening {formatMoney(detail.openingBalance, currency)}</Badge>
                <Badge tone="negative">
                  Spent {formatMoney(balanceById.get(detail.id)?.spent ?? 0, currency)}
                </Badge>
                {balanceById.get(detail.id)?.transferIn ? (
                  <Badge tone="positive">
                    In {formatMoney(balanceById.get(detail.id)?.transferIn ?? 0, currency)}
                  </Badge>
                ) : null}
                {balanceById.get(detail.id)?.transferOut ? (
                  <Badge tone="negative">
                    Out {formatMoney(balanceById.get(detail.id)?.transferOut ?? 0, currency)}
                  </Badge>
                ) : null}
              </div>
            </Card>

            <div>
              <SectionTitle title="Activity" />
              {detailActivity.length === 0 ? (
                <p className="text-sm text-foreground/55">No activity on this account yet.</p>
              ) : (
                <div className="space-y-2">
                  {detailActivity.map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center gap-3 rounded-[24px] bg-surface-muted px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{row.label}</p>
                        <p className="text-xs text-foreground/50">{formatDate(row.date)}</p>
                      </div>
                      <span
                        className={
                          "text-sm font-semibold tabular-nums " +
                          (row.tone === "neutral"
                            ? "text-foreground/80"
                            : row.amount >= 0
                              ? "text-positive"
                              : "text-negative")
                        }
                      >
                        {row.amount >= 0 ? "+" : "-"}
                        {formatMoney(Math.abs(row.amount), currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <SectionTitle title="Transfers" />
              {transfers.filter(
                (t) => t.fromAccountId === detail.id || t.toAccountId === detail.id
              ).length === 0 ? (
                <p className="text-sm text-foreground/55">No transfers recorded.</p>
              ) : (
                <Card className="gap-2 p-0">
                  {transfers
                    .filter(
                      (t) => t.fromAccountId === detail.id || t.toAccountId === detail.id
                    )
                    .map((transfer) => {
                      const outgoing = transfer.fromAccountId === detail.id;
                      const other = outgoing
                        ? accountName(transfer.toAccountId)
                        : accountName(transfer.fromAccountId);
                      return (
                        <div
                          key={transfer.id}
                          className="flex items-center gap-3 px-3 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {outgoing ? `To ${other}` : `From ${other}`}
                              {transfer.note?.trim() ? ` · ${transfer.note.trim()}` : ""}
                            </p>
                            <p className="text-xs text-foreground/50">
                              {formatDate(transfer.date)}
                            </p>
                          </div>
                          <span
                            className={
                              "text-sm font-semibold tabular-nums " +
                              (outgoing ? "text-foreground/70" : "text-positive")
                            }
                          >
                            {outgoing ? "−" : "+"}
                            {formatMoney(transfer.amount, currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setConfirmTransferId(transfer.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-negative hover:bg-negative/10"
                            aria-label="Delete transfer"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                </Card>
              )}
            </div>

            <Button variant="danger" fullWidth onClick={() => setConfirm(detail)}>
              Delete account
            </Button>
          </div>
        )}
      </Sheet>

      {/* Transfer between accounts */}
      <Sheet
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Transfer"
        footer={
          <Button fullWidth loading={savingTransfer} onClick={saveTransfer}>Transfer</Button>
        }
      >
        <div className="space-y-4">
          <FormField label="From">
            <Select value={transferFrom} onChange={(e) => setTransferFrom(e.target.value)}>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="To">
            <Select value={transferTo} onChange={(e) => setTransferTo(e.target.value)}>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Amount">
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              placeholder="0"
            />
          </FormField>
          <DatePicker label="Date" value={transferDate} onChange={setTransferDate} />
          <FormField label="Note (optional)">
            <Textarea
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
              placeholder="e.g. ATM withdrawal"
            />
          </FormField>
        </div>
      </Sheet>

      {/* Add income */}
      <Sheet
        open={incomeOpen}
        onClose={() => setIncomeOpen(false)}
        title="Add income"
        footer={
          <Button fullWidth loading={savingIncome} onClick={saveIncome}>
            Save income
          </Button>
        }
      >
        <div className="space-y-4">
          <FormField label="Account">
            <Select value={incomeAccountId} onChange={(e) => setIncomeAccountId(e.target.value)}>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Amount">
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              value={incomeAmount}
              onChange={(e) => setIncomeAmount(e.target.value)}
              placeholder="0"
            />
          </FormField>
          <DatePicker label="Date" value={incomeDate} onChange={setIncomeDate} />
          <FormField label="Note (optional)">
            <Textarea
              value={incomeNote}
              onChange={(e) => setIncomeNote(e.target.value)}
              placeholder="e.g. Salary, top-up, freelance"
            />
          </FormField>
        </div>
      </Sheet>

      {/* Transfer confirm */}
      <ConfirmDialog
        open={confirmTransferId !== null}
        onClose={() => setConfirmTransferId(null)}
        title="Delete transfer?"
        confirmLabel="Delete"
        onConfirm={confirmDeleteTransfer}
      >
        <p className="text-sm text-foreground/70">
          This transfer will be removed and both account balances will recalculate.
        </p>
      </ConfirmDialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title="Delete account?"
        confirmLabel="Delete account"
        loading={deleting}
        onConfirm={removeAccount}
      >
        <p className="text-sm text-foreground/70">
          {confirm?.name} will be removed. Expenses that used it stay in your ledger.
        </p>
      </ConfirmDialog>
    </div>
  );
}

