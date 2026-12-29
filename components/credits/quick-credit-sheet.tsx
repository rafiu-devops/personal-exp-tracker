"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, FormField, Select, Sheet, Textarea } from "@/components/ui";
import { AmountField, DatePicker } from "@/components/clay/extended";
import { useData } from "@/lib/data-context";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";
import type { CreditType } from "@/lib/types";

interface QuickCreditSheetProps {
  open: boolean;
  type: CreditType;
  onClose: () => void;
}

export function QuickCreditSheet({ open, type, onClose }: QuickCreditSheetProps) {
  const { people, accounts, addCredit } = useData();
  const { toast } = useToast();
  const [personId, setPersonId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [accountId, setAccountId] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPersonId(people[0]?.id ?? "");
    setAmount("");
    setDate(todayISO());
    setAccountId(accounts[0]?.id ?? "");
    setNote("");
    // Reset only when opened or type changes so live snapshots never wipe typed input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type]);

  const isGiven = type === "given";
  const title = isGiven ? "Owed to you" : "You owe";
  const personName = people.find((p) => p.id === personId)?.name ?? "";

  const save = async () => {
    if (!personId) {
      toast("Select a person", "error");
      return;
    }
    const value = Math.round(Number(amount));
    if (!Number.isFinite(value) || value <= 0) {
      toast("Enter an amount greater than 0", "error");
      return;
    }
    setSaving(true);
    try {
      await addCredit({
        personId,
        type,
        amount: value,
        date,
        note: note.trim() || undefined,
        accountId: accountId || undefined,
      });
      toast(isGiven ? "Added to Owed to you" : "Added to You owe", "success");
      onClose();
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Button fullWidth loading={saving} disabled={!personId || saving} onClick={save}>
          {isGiven ? "Save as owed to you" : "Save as you owe"}
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-foreground/65">
          {isGiven
            ? personName
              ? `You gave money to ${personName} — they owe you.`
              : "Record money you gave to someone."
            : personName
              ? `You took money from ${personName} — you owe them.`
              : "Record money you owe someone."}
        </p>

        <FormField label="Person">
          {people.length === 0 ? (
            <p className="text-sm text-foreground/60">
              No people added yet.{" "}
              <Link href="/people" onClick={onClose} className="font-semibold text-brand">
                Add a person
              </Link>{" "}
              first.
            </p>
          ) : (
            <Select value={personId} onChange={(e) => setPersonId(e.target.value)}>
              <option value="">Select a person</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          )}
        </FormField>

        <AmountField label="Amount" value={amount} onChange={setAmount} />

        <DatePicker label="Date" value={date} onChange={setDate} />

        {accounts.length > 0 && (
          <FormField label={isGiven ? "Paid from account" : "Received into account"}>
            <Select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              <option value="">No account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </FormField>
        )}

        <FormField label="Note (optional)">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Lunch, bill, borrowed cash"
            maxLength={300}
          />
        </FormField>

        <div className="pt-1 text-center">
          <Link
            href="/credits"
            onClick={onClose}
            className="text-xs font-semibold text-brand underline-offset-4 hover:underline"
          >
            View &amp; settle all balances
          </Link>
        </div>
      </div>
    </Sheet>
  );
}
