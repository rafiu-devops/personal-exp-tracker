"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import {
  Button,
  Card,
  FormField,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import { AmountField, DatePicker } from "@/components/clay/extended";
import { useData } from "@/lib/data-context";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";
import { SELF_ID } from "@/lib/types";

export default function NewCreditPage() {
  const router = useRouter();
  const { people, accounts, addCredit } = useData();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [personId, setPersonId] = useState("");
  const [type, setType] = useState<"given" | "received">("given");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [accountId, setAccountId] = useState("");

  const selfName = "You";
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
      toast("Credit recorded", "success");
      router.push("/credits");
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSaving(false);
    }
  };

  const directionLabel =
    type === "given"
      ? `${personName || "Selected person"} owes you`
      : `You owe ${personName || "selected person"}`;

  return (
    <div className="space-y-4">
      <PageHeader
        title="New credit"
        subtitle={
          type === "given"
            ? "Record money you lent to someone"
            : "Record money you borrowed from someone"
        }
        back="/credits"
      />
      <Card className="space-y-4">
        <FormField label="Person">
          {people.length === 0 ? (
            <p className="text-sm text-foreground/60">
              No people yet.{" "}
              <Link href="/people" className="font-semibold text-brand">
                Add a person first
              </Link>{" "}
              to record a credit.
            </p>
          ) : (
            <Select value={personId} onChange={(e) => setPersonId(e.target.value)}>
              <option value="">Select a person</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label="Direction">
          <Select value={type} onChange={(e) => setType(e.target.value as "given" | "received")}>
            <option value="given">I lent money (they owe me)</option>
            <option value="received">I borrowed money (I owe them)</option>
          </Select>
          <p className="text-xs text-foreground/55 mt-1">{directionLabel}</p>
        </FormField>
        <AmountField label="Amount" value={amount} onChange={setAmount} />
        <DatePicker label="Date" value={date} onChange={setDate} />
        {accounts.length > 0 && (
          <FormField
            label={type === "given" ? "Paid from account" : "Received into account"}
          >
            <Select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              <option value="">Choose an account</option>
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
            placeholder="e.g. Lent for weekend trip"
            maxLength={300}
          />
        </FormField>
      </Card>
      <Button size="lg" fullWidth loading={saving} onClick={save} disabled={!personId || saving}>
        Record credit
      </Button>
    </div>
  );
}
