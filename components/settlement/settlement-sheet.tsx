"use client";

import { useEffect, useState } from "react";
import { Button, FormField, Input, Select, Sheet, Textarea } from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { AmountField, DatePicker } from "@/components/clay/extended";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";
import { SELF_ID } from "@/lib/types";

export interface SettlementPreset {
  personId?: string;
  direction: "theyOwe" | "iOwe";
  amount?: number;
}

export function SettlementSheet({
  open,
  onClose,
  preset,
  groupId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  preset?: SettlementPreset;
  groupId?: string;
  onSaved?: () => void;
}) {
  const { profile } = useAuth();
  const { people, accounts, addSettlement } = useData();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [personId, setPersonId] = useState("");
  const [direction, setDirection] = useState<"theyOwe" | "iOwe">("theyOwe");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [accountId, setAccountId] = useState("");

  const selfName = profile?.name ?? "You";
  const personName = people.find((person) => person.id === personId)?.name ?? "";
  const fromPersonId = direction === "theyOwe" ? personId : SELF_ID;
  const toPersonId = direction === "theyOwe" ? SELF_ID : personId;
  const touchesSelf = true;

  useEffect(() => {
    if (!open) return;
    if (preset) {
      setPersonId(preset.personId ?? "");
      setDirection(preset.direction);
      setAmount(preset.amount ? String(preset.amount) : "");
    } else {
      setPersonId(people[0]?.id ?? "");
      setDirection("theyOwe");
      setAmount("");
    }
    setDate(todayISO());
    setNote("");
    setAccountId(accounts[0]?.id ?? "");
    // Only initialize when the sheet opens or preset changes so live Firestore
    // updates to `people` / `accounts` never wipe what the user is typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, preset]);

  const save = async () => {
    const value = Math.round(Number(amount));
    if (!personId || !fromPersonId || !toPersonId || fromPersonId === toPersonId) {
      toast("Choose two different people", "error");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      toast("Enter an amount greater than 0", "error");
      return;
    }
    setSaving(true);
    try {
      await addSettlement({
        fromPersonId,
        toPersonId,
        amount: value,
        date,
        note,
        accountId: touchesSelf ? accountId : "",
        groupId: groupId ?? "",
      });
      toast("Settlement recorded", "success");
      onSaved?.();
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
      title="Record a settlement"
      footer={
        <Button fullWidth onClick={save} loading={saving} disabled={!personId || saving}>
          Save settlement
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="settlement-direction">
          <p><strong>{personName ? (direction === "theyOwe" ? personName : selfName) : "Choose a person"}</strong> pays <strong>{direction === "theyOwe" ? selfName : personName || "the selected person"}</strong></p>
          <button type="button" aria-label="Swap payment direction" onClick={() => setDirection((current) => current === "theyOwe" ? "iOwe" : "theyOwe")}><ArrowLeftIcon className="h-5 w-5" /></button>
        </div>
        <FormField label="Person">
          <Select value={personId} onChange={(e) => setPersonId(e.target.value)}>
            <option value="">Select a person</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </FormField>

        <AmountField label="Amount" value={amount} onChange={setAmount} />

        <DatePicker label="Date" value={date} onChange={setDate} />

        {touchesSelf && accounts.length > 0 && (
          <FormField
            label={fromPersonId === SELF_ID ? "Paid from account" : "Received into account"}
          >
              <Select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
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
            placeholder="e.g. Paid back in cash"
          />
        </FormField>
      </div>
    </Sheet>
  );
}

