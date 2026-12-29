"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Card,
  FormField,
  Input,
  Label,
  SegmentedControl,
  Select,
  Textarea,
} from "@/components/ui";
import { CategoryPicker } from "./category-picker";
import { SplitEditor } from "./split-editor";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";
import { todayISO } from "@/lib/format";
import { useOnline } from "@/lib/online";
import { SELF_ID } from "@/lib/types";
import { expenseFormSchema, type ExpenseFormValues } from "@/lib/validation";
import type { Expense } from "@/lib/types";
import { AmountField, DatePicker } from "@/components/clay/extended";

export function ExpenseForm({
  initial,
  defaultKind = "personal",
  defaultGroupId = "",
  onSaved,
}: {
  initial?: Expense;
  defaultKind?: Expense["kind"];
  defaultGroupId?: string;
  onSaved?: (id: string) => void;
}) {
  const router = useRouter();
  const { profile } = useAuth();
  const { categories, people, groups, accounts, addExpense, updateExpense } = useData();
  const { toast } = useToast();
  const online = useOnline();
  const [saving, setSaving] = useState(false);

  const defaultValues = useMemo<ExpenseFormValues>(
    () => ({
      kind: initial?.kind ?? defaultKind,
      title: initial?.title ?? "",
      amount: (initial?.amount ?? "") as unknown as number,
      categoryId: initial?.categoryId ?? "",
      date: initial?.date ?? todayISO(),
      note: initial?.note ?? "",
      accountId: initial?.accountId ?? "",
      groupId: initial?.groupId ?? defaultGroupId,
      payerId: initial?.payerId ?? SELF_ID,
      participantIds:
        initial?.participantIds ??
        ((initial?.kind ?? defaultKind) === "shared" ? [SELF_ID] : []),
      splitType: initial?.splitType ?? "equal",
      entries: initial?.splits
        ? initial.splitType === "percentage" && initial.amount > 0
          ? initial.splits.map((s, idx, arr) => {
              if (idx < arr.length - 1) {
                return {
                  personId: s.personId,
                  value: Math.round((s.owedAmount / initial.amount) * 10000) / 100,
                };
              }
              const prior = arr
                .slice(0, -1)
                .reduce(
                  (acc, item) =>
                    acc + Math.round((item.owedAmount / initial.amount) * 10000) / 100,
                  0
                );
              return {
                personId: s.personId,
                value: Math.round((100 - prior) * 100) / 100,
              };
            })
          : initial.splits.map((s) => ({ personId: s.personId, value: s.owedAmount }))
        : [],
    }),
    [initial, defaultKind, defaultGroupId]
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema) as Resolver<ExpenseFormValues>,
    defaultValues,
  });

  const kind = watch("kind");
  const categoryId = watch("categoryId");
  const accountId = watch("accountId");
  const payerId = watch("payerId");
  const participantIds = watch("participantIds") ?? [];
  const splitType = watch("splitType");
  const entries = watch("entries") ?? [];
  const groupId = watch("groupId");

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setValue("categoryId", categories[0].id, { shouldValidate: false });
    }
  }, [categoryId, categories, setValue]);

  useEffect(() => {
    if (!accountId && accounts.length > 0) {
      setValue("accountId", accounts[0].id, { shouldValidate: false });
    }
  }, [accountId, accounts, setValue]);

  const onSubmit = async (values: ExpenseFormValues) => {
    setSaving(true);
    try {
      if (initial) {
        await updateExpense(initial.id, values);
        toast("Expense updated", "success");
        if (onSaved) {
          onSaved(initial.id);
        } else {
          router.push(`/expenses/detail?id=${initial.id}`);
        }
      } else {
        const id = await addExpense(values);
        toast("Expense saved", "success");
        if (onSaved) {
          onSaved(id);
        } else {
          router.push(online ? `/expenses/detail?id=${id}` : "/expenses");
        }
      }
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSaving(false);
    }
  };

  const onSelectGroup = (id: string) => {
    setValue("groupId", id);
    const group = groups.find((g) => g.id === id);
    if (group) {
      const members = [SELF_ID, ...group.memberIds.filter((m) => people.some((p) => p.id === m))];
      setValue("participantIds", members, { shouldValidate: false });
      setValue("payerId", SELF_ID, { shouldValidate: false });
      setValue(
        "entries",
        members.map((pid, idx) => {
          if (splitType !== "percentage") return { personId: pid, value: 0 };
          const base = Math.floor((100 / members.length) * 100) / 100;
          if (idx < members.length - 1) return { personId: pid, value: base };
          const rest = Math.round((100 - base * (members.length - 1)) * 100) / 100;
          return { personId: pid, value: rest };
        })
      );
    }
  };

  const splitError = (errors as Record<string, { message?: string }>).splitError?.message;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="expense-form space-y-4 pb-4" noValidate>
      <SegmentedControl
        value={kind}
        onChange={(next) => {
          setValue("kind", next, { shouldValidate: false });
          if (next === "shared" && participantIds.length === 0) {
            setValue("participantIds", [SELF_ID], { shouldValidate: false });
          }
        }}
        options={[
          { value: "personal", label: "Personal" },
          { value: "shared", label: "Shared" },
        ]}
      />

      <Card className="expense-form-card space-y-4">
        <AmountField label="Amount" value={String(watch("amount") ?? "")} onChange={(value) => setValue("amount", value === "" ? "" as unknown as number : Number(value), { shouldValidate:true })} error={errors.amount?.message} />

        <FormField label="Title (optional)" error={errors.title?.message}>
          <Input placeholder="e.g. Dinner with friends" {...register("title")} />
        </FormField>

        <FormField label="Category" error={errors.categoryId?.message}>
          <CategoryPicker
            value={categoryId}
            onChange={(id) => setValue("categoryId", id, { shouldValidate: true })}
          />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <DatePicker label="Date" value={watch("date")} onChange={(value) => setValue("date", value, { shouldValidate: true })} />
          <FormField label="Account">
            <Select {...register("accountId")}>
              <option value="">Unassigned</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField label="Note (optional)">
          <Textarea placeholder="Anything worth remembering..." {...register("note")} />
        </FormField>
      </Card>

      {kind === "shared" && (
        <Card className="space-y-4">
          <div>
            <Label>Group (optional)</Label>
            <Select value={groupId} onChange={(e) => onSelectGroup(e.target.value)}>
              <option value="">No group</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </Select>
          </div>

          <SplitEditor
            amount={Number(watch("amount")) || 0}
            people={people}
            selfName={profile?.name ?? "You"}
            value={{ payerId, participantIds, splitType, entries }}
            onChange={(next) => {
              if (next.payerId !== undefined)
                setValue("payerId", next.payerId, { shouldValidate: true });
              if (next.participantIds !== undefined)
                setValue("participantIds", next.participantIds, { shouldValidate: true });
              if (next.splitType !== undefined)
                setValue("splitType", next.splitType, { shouldValidate: false });
              if (next.entries !== undefined)
                setValue("entries", next.entries, { shouldValidate: false });
            }}
          />

          {(splitError || errors.participantIds?.message || errors.payerId?.message) && (
            <p className="rounded-[24px] bg-negative/10 px-3 py-2 text-sm text-negative">
              {splitError || errors.participantIds?.message || errors.payerId?.message}
            </p>
          )}
        </Card>
      )}

      <Button type="submit" size="lg" fullWidth loading={saving} className="expense-save-button">
        {initial ? "Save changes" : "Save expense"}
      </Button>
    </form>
  );
}

