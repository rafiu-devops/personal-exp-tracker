"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { onSnapshot } from "firebase/firestore";
import { useAuth } from "./auth-context";
import { isFirebaseConfigured } from "./firebase";
import { stripUndefined, userCollection, withId } from "./firestore";
import { isOnline } from "./online";
import { accountTypeMeta } from "./accounts";
import { computeShares } from "./split";
import { SELF_ID } from "./types";
import {
  applyPendingOps,
  enqueuePendingOp,
  flushPendingOps,
  getOfflineCollection,
  getPendingOps,
  setOfflineCollection,
  type PendingOpKind,
} from "./offline-storage";
import type {
  Account,
  Category,
  Credit,
  Expense,
  ExpenseSplit,
  Group,
  Income,
  Person,
  Settlement,
  Transfer,
} from "./types";
import type {
  AccountValues,
  CategoryValues,
  CreditValues,
  ExpenseFormValues,
  GroupValues,
  IncomeValues,
  PersonValues,
  SettlementValues,
  TransferValues,
} from "./validation";

interface DataContextValue {
  categories: Category[];
  people: Person[];
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  credits: Credit[];
  accounts: Account[];
  incomes: Income[];
  transfers: Transfer[];
  loading: boolean;
  error: string | null;
  resolveName: (personId: string) => string;
  resolveCategory: (categoryId: string) => Category | undefined;
  resolvePerson: (personId: string) => Person | undefined;
  resolveAccount: (accountId: string) => Account | undefined;
  addCategory: (values: CategoryValues) => Promise<string>;
  updateCategory: (id: string, values: Partial<CategoryValues>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  addPerson: (values: PersonValues) => Promise<string>;
  updatePerson: (id: string, values: Partial<PersonValues>) => Promise<void>;
  deletePerson: (id: string) => Promise<void>;
  addGroup: (values: GroupValues) => Promise<string>;
  updateGroup: (id: string, values: Partial<GroupValues>) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
  addExpense: (values: ExpenseFormValues) => Promise<string>;
  updateExpense: (id: string, values: ExpenseFormValues) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addSettlement: (values: SettlementValues) => Promise<string>;
  deleteSettlement: (id: string) => Promise<void>;
  addCredit: (values: CreditValues) => Promise<string>;
  updateCredit: (id: string, values: Partial<CreditValues>) => Promise<void>;
  deleteCredit: (id: string) => Promise<void>;
  settleCredit: (id: string, settledAmount: number) => Promise<void>;
  addAccount: (values: AccountValues) => Promise<string>;
  updateAccount: (id: string, values: Partial<AccountValues>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  addIncome: (values: IncomeValues) => Promise<string>;
  deleteIncome: (id: string) => Promise<void>;
  addTransfer: (values: TransferValues) => Promise<string>;
  deleteTransfer: (id: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function cleanOptional(value?: string): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Queue a mutation durably for background sync and attempt an immediate
 * non-blocking flush when online. Because the UI has already updated React
 * state + localStorage, every operation completes in 0ms offline and online.
 */
function persistOp(
  uid: string,
  collection: string,
  docId: string,
  kind: PendingOpKind,
  payload?: Record<string, unknown>
): void {
  if (!uid || uid.startsWith("offline_") || !isFirebaseConfigured()) return;
  enqueuePendingOp(uid, {
    collection,
    docId,
    kind,
    payload: payload ? stripUndefined(payload) : undefined,
  });
  if (isOnline()) {
    void flushPendingOps(uid);
  }
}

/** Build the persisted expense payload (with computed splits) from form values. */
function buildExpense(values: ExpenseFormValues): Omit<Expense, "id" | "createdAt"> {
  const amount = Math.round(values.amount);
  const base = {
    kind: values.kind,
    groupId: cleanOptional(values.groupId),
    title: values.title.trim(),
    amount,
    categoryId: values.categoryId,
    date: values.date,
    note: cleanOptional(values.note),
    accountId: cleanOptional(values.accountId),
    updatedAt: Date.now(),
  };

  if (values.kind === "personal") {
    const split: ExpenseSplit = {
      personId: SELF_ID,
      owedAmount: amount,
      paidAmount: amount,
      settledAmount: 0,
    };
    return {
      ...base,
      payerId: SELF_ID,
      participantIds: [SELF_ID],
      splitType: "equal",
      splits: [split],
      status: "active",
    };
  }

  const shares = computeShares(
    amount,
    values.splitType,
    values.participantIds,
    values.entries
  );
  const splits: ExpenseSplit[] = shares.map((share) => ({
    personId: share.personId,
    owedAmount: share.owedAmount,
    paidAmount: share.personId === values.payerId ? amount : 0,
    settledAmount: 0,
  }));

  return {
    ...base,
    payerId: values.payerId,
    participantIds: values.participantIds,
    splitType: values.splitType,
    splits,
    status: "active",
  };
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, profile, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [credits, setCredits] = useState<Credit[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [pending, setPending] = useState(0);
  const [hydratedUid, setHydratedUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uid = user?.uid;

  // Silently flush any queued offline writes whenever connectivity returns.
  useEffect(() => {
    if (!uid || uid.startsWith("offline_") || !isFirebaseConfigured()) return;
    const sync = () => {
      if (isOnline()) {
        void flushPendingOps(uid);
      }
    };
    sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [uid]);

  useEffect(() => {
    if (!uid) {
      setCategories([]);
      setPeople([]);
      setGroups([]);
      setExpenses([]);
      setSettlements([]);
      setCredits([]);
      setAccounts([]);
      setIncomes([]);
      setTransfers([]);
      setPending(0);
      setHydratedUid(null);
      setError(null);
      return;
    }

    // Hydrate immediately from device storage so every screen is interactive in 0ms.
    const ops = getPendingOps(uid);
    const loadLocal = <T extends { id: string }>(name: string) =>
      applyPendingOps(getOfflineCollection<T>(uid, name), ops, name);

    setCategories(loadLocal<Category>("categories"));
    setPeople(loadLocal<Person>("people"));
    setGroups(loadLocal<Group>("groups"));
    setExpenses(loadLocal<Expense>("expenses"));
    setSettlements(loadLocal<Settlement>("settlements"));
    setCredits(loadLocal<Credit>("credits"));
    setAccounts(loadLocal<Account>("accounts"));
    setIncomes(loadLocal<Income>("incomes"));
    setTransfers(loadLocal<Transfer>("transfers"));
    setHydratedUid(uid);
    setError(null);

    if (uid.startsWith("offline_") || !isFirebaseConfigured()) {
      setPending(0);
      return;
    }

    // Don't block UI when offline — local cache is already live.
    setPending(isOnline() ? 9 : 0);

    const done = () => setPending((p) => Math.max(0, p - 1));
    const handleCollectionError = (collectionName: string) => (err: unknown) => {
      console.error(`Snapshot error for ${collectionName}:`, err);
      // Keep current in-memory state intact so unrelated collections are never clobbered.
      if (isOnline()) {
        setError("Could not sync some data right now.");
      }
      done();
    };

    const mergeAndStore = <T extends { id: string }>(
      collectionName: string,
      incoming: T[],
      setter: (items: T[]) => void
    ) => {
      const merged = applyPendingOps(incoming, getPendingOps(uid), collectionName);
      setter(merged);
      setOfflineCollection(uid, collectionName, merged);
      done();
    };

    const subs = [
      onSnapshot(
        userCollection(uid, "categories"),
        (snap) => mergeAndStore("categories", snap.docs.map((d) => withId<Category>(d)), setCategories),
        handleCollectionError("categories")
      ),
      onSnapshot(
        userCollection(uid, "people"),
        (snap) => mergeAndStore("people", snap.docs.map((d) => withId<Person>(d)), setPeople),
        handleCollectionError("people")
      ),
      onSnapshot(
        userCollection(uid, "groups"),
        (snap) => mergeAndStore("groups", snap.docs.map((d) => withId<Group>(d)), setGroups),
        handleCollectionError("groups")
      ),
      onSnapshot(
        userCollection(uid, "expenses"),
        (snap) => mergeAndStore("expenses", snap.docs.map((d) => withId<Expense>(d)), setExpenses),
        handleCollectionError("expenses")
      ),
      onSnapshot(
        userCollection(uid, "settlements"),
        (snap) => mergeAndStore("settlements", snap.docs.map((d) => withId<Settlement>(d)), setSettlements),
        handleCollectionError("settlements")
      ),
      onSnapshot(
        userCollection(uid, "credits"),
        (snap) => mergeAndStore("credits", snap.docs.map((d) => withId<Credit>(d)), setCredits),
        handleCollectionError("credits")
      ),
      onSnapshot(
        userCollection(uid, "accounts"),
        (snap) => mergeAndStore("accounts", snap.docs.map((d) => withId<Account>(d)), setAccounts),
        handleCollectionError("accounts")
      ),
      onSnapshot(
        userCollection(uid, "incomes"),
        (snap) => mergeAndStore("incomes", snap.docs.map((d) => withId<Income>(d)), setIncomes),
        handleCollectionError("incomes")
      ),
      onSnapshot(
        userCollection(uid, "transfers"),
        (snap) => mergeAndStore("transfers", snap.docs.map((d) => withId<Transfer>(d)), setTransfers),
        handleCollectionError("transfers")
      ),
    ];

    return () => subs.forEach((unsub) => unsub());
  }, [uid]);

  const resolveName = useCallback(
    (personId: string) => {
      if (personId === SELF_ID) return profile?.name ?? "You";
      return people.find((p) => p.id === personId)?.name ?? "Unknown";
    },
    [people, profile]
  );

  const resolveCategory = useCallback(
    (categoryId: string) => categories.find((c) => c.id === categoryId),
    [categories]
  );

  const resolvePerson = useCallback(
    (personId: string) => people.find((p) => p.id === personId),
    [people]
  );

  const resolveAccount = useCallback(
    (accountId: string) => accounts.find((a) => a.id === accountId),
    [accounts]
  );

  const requireUid = useCallback(() => {
    if (!uid) throw new Error("You must be signed in");
    return uid;
  }, [uid]);

  const addCategory = useCallback(async (values: CategoryValues) => {
    const u = requireUid();
    const id = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const category: Category = { ...values, id, isDefault: false, createdAt: Date.now() };

    setCategories((prev) => {
      const next = [...prev, category];
      setOfflineCollection(u, "categories", next);
      return next;
    });
    persistOp(u, "categories", id, "set", {
      ...values,
      isDefault: false,
      createdAt: category.createdAt,
    });
    return id;
  }, [requireUid]);

  const updateCategory = useCallback(async (id: string, values: Partial<CategoryValues>) => {
    const u = requireUid();
    setCategories((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, ...values } : c));
      setOfflineCollection(u, "categories", next);
      return next;
    });
    persistOp(u, "categories", id, "update", values as Record<string, unknown>);
  }, [requireUid]);

  const deleteCategory = useCallback(async (id: string) => {
    const u = requireUid();
    setCategories((prev) => {
      const next = prev.filter((c) => c.id !== id);
      setOfflineCollection(u, "categories", next);
      return next;
    });
    persistOp(u, "categories", id, "delete");
  }, [requireUid]);

  const addPerson = useCallback(async (values: PersonValues) => {
    const u = requireUid();
    const id = `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const person: Person = {
      id,
      name: values.name.trim(),
      phone: cleanOptional(values.phone),
      email: cleanOptional(values.email),
      createdAt: Date.now(),
    };

    setPeople((prev) => {
      const next = [...prev, person];
      setOfflineCollection(u, "people", next);
      return next;
    });
    persistOp(u, "people", id, "set", person as unknown as Record<string, unknown>);
    return id;
  }, [requireUid]);

  const updatePerson = useCallback(async (id: string, values: Partial<PersonValues>) => {
    const u = requireUid();
    const patch = {
      ...values,
      ...(values.name !== undefined ? { name: values.name.trim() } : {}),
      ...(values.phone !== undefined ? { phone: cleanOptional(values.phone) } : {}),
      ...(values.email !== undefined ? { email: cleanOptional(values.email) } : {}),
    };
    setPeople((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...patch } : p));
      setOfflineCollection(u, "people", next);
      return next;
    });
    persistOp(u, "people", id, "update", patch as Record<string, unknown>);
  }, [requireUid]);

  const deletePerson = useCallback(async (id: string) => {
    const u = requireUid();
    setPeople((prev) => {
      const next = prev.filter((p) => p.id !== id);
      setOfflineCollection(u, "people", next);
      return next;
    });
    persistOp(u, "people", id, "delete");
  }, [requireUid]);

  const addGroup = useCallback(async (values: GroupValues) => {
    const u = requireUid();
    const now = Date.now();
    const id = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const group: Group = {
      id,
      name: values.name.trim(),
      description: cleanOptional(values.description),
      memberIds: values.memberIds ?? [],
      archived: false,
      createdAt: now,
      updatedAt: now,
    };

    setGroups((prev) => {
      const next = [...prev, group];
      setOfflineCollection(u, "groups", next);
      return next;
    });
    persistOp(u, "groups", id, "set", group as unknown as Record<string, unknown>);
    return id;
  }, [requireUid]);

  const updateGroup = useCallback(async (id: string, values: Partial<GroupValues>) => {
    const u = requireUid();
    const patch = {
      ...values,
      ...(values.name !== undefined ? { name: values.name.trim() } : {}),
      ...(values.description !== undefined
        ? { description: cleanOptional(values.description) }
        : {}),
      updatedAt: Date.now(),
    };
    setGroups((prev) => {
      const next = prev.map((g) => (g.id === id ? { ...g, ...patch } : g));
      setOfflineCollection(u, "groups", next);
      return next;
    });
    persistOp(u, "groups", id, "update", patch as Record<string, unknown>);
  }, [requireUid]);

  const deleteGroup = useCallback(async (id: string) => {
    const u = requireUid();
    setGroups((prev) => {
      const next = prev.filter((g) => g.id !== id);
      setOfflineCollection(u, "groups", next);
      return next;
    });
    persistOp(u, "groups", id, "delete");
  }, [requireUid]);

  const addExpense = useCallback(async (values: ExpenseFormValues) => {
    const u = requireUid();
    const payload = buildExpense(values);
    const id = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const expense: Expense = { ...payload, id, createdAt: Date.now() };

    setExpenses((prev) => {
      const next = [expense, ...prev];
      setOfflineCollection(u, "expenses", next);
      return next;
    });
    persistOp(u, "expenses", id, "set", { ...payload, createdAt: expense.createdAt });
    return id;
  }, [requireUid]);

  const updateExpense = useCallback(async (id: string, values: ExpenseFormValues) => {
    const u = requireUid();
    const payload = buildExpense(values);
    setExpenses((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, ...payload } : e));
      setOfflineCollection(u, "expenses", next);
      return next;
    });
    persistOp(u, "expenses", id, "set", payload as unknown as Record<string, unknown>);
  }, [requireUid]);

  const deleteExpense = useCallback(async (id: string) => {
    const u = requireUid();
    setExpenses((prev) => {
      const next = prev.filter((e) => e.id !== id);
      setOfflineCollection(u, "expenses", next);
      return next;
    });
    persistOp(u, "expenses", id, "delete");
  }, [requireUid]);

  const addSettlement = useCallback(async (values: SettlementValues) => {
    const u = requireUid();
    const id = `stl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const settlement: Settlement = {
      id,
      fromPersonId: values.fromPersonId,
      toPersonId: values.toPersonId,
      amount: Math.round(values.amount),
      date: values.date,
      note: cleanOptional(values.note),
      accountId: cleanOptional(values.accountId),
      groupId: cleanOptional(values.groupId),
      createdAt: Date.now(),
    };

    setSettlements((prev) => {
      const next = [settlement, ...prev];
      setOfflineCollection(u, "settlements", next);
      return next;
    });
    persistOp(u, "settlements", id, "set", settlement as unknown as Record<string, unknown>);
    return id;
  }, [requireUid]);

  const deleteSettlement = useCallback(async (id: string) => {
    const u = requireUid();
    setSettlements((prev) => {
      const next = prev.filter((s) => s.id !== id);
      setOfflineCollection(u, "settlements", next);
      return next;
    });
    persistOp(u, "settlements", id, "delete");
  }, [requireUid]);

  const addCredit = useCallback(async (values: CreditValues) => {
    const u = requireUid();
    const id = `crd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const credit: Credit = {
      id,
      personId: values.personId,
      type: values.type,
      amount: Math.round(values.amount),
      date: values.date,
      note: cleanOptional(values.note),
      accountId: cleanOptional(values.accountId),
      status: "outstanding",
      settledAmount: 0,
      createdAt: Date.now(),
    };

    setCredits((prev) => {
      const next = [credit, ...prev];
      setOfflineCollection(u, "credits", next);
      return next;
    });
    persistOp(u, "credits", id, "set", credit as unknown as Record<string, unknown>);
    return id;
  }, [requireUid]);

  const updateCredit = useCallback(async (id: string, values: Partial<CreditValues>) => {
    const u = requireUid();
    const patch = {
      ...values,
      ...(values.amount !== undefined ? { amount: Math.round(values.amount) } : {}),
      ...(values.note !== undefined ? { note: cleanOptional(values.note) } : {}),
      ...(values.accountId !== undefined ? { accountId: cleanOptional(values.accountId) } : {}),
    };
    setCredits((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, ...patch } : c));
      setOfflineCollection(u, "credits", next);
      return next;
    });
    persistOp(u, "credits", id, "update", patch as Record<string, unknown>);
  }, [requireUid]);

  const deleteCredit = useCallback(async (id: string) => {
    const u = requireUid();
    setCredits((prev) => {
      const next = prev.filter((c) => c.id !== id);
      setOfflineCollection(u, "credits", next);
      return next;
    });
    persistOp(u, "credits", id, "delete");
  }, [requireUid]);

  const settleCredit = useCallback(
    async (id: string, settledAmount: number) => {
      const u = requireUid();
      const settledAt = Date.now();
      let patch: Record<string, unknown> | null = null;
      setCredits((prev) => {
        const next = prev.map((c) => {
          if (c.id !== id) return c;
          const newSettled = Math.round(c.settledAmount + settledAmount);
          const status: Credit["status"] =
            newSettled >= c.amount ? "settled" : "partially-settled";
          patch = { settledAmount: newSettled, status, settledAt };
          return { ...c, settledAmount: newSettled, status, settledAt };
        });
        setOfflineCollection(u, "credits", next);
        return next;
      });
      if (patch) {
        persistOp(u, "credits", id, "update", patch);
      }
    },
    [requireUid]
  );

  const addAccount = useCallback(async (values: AccountValues) => {
    const u = requireUid();
    const now = Date.now();
    const id = `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const meta = accountTypeMeta(values.type);
    const account: Account = {
      id,
      name: values.name.trim(),
      type: values.type,
      openingBalance: Math.round(values.openingBalance ?? 0),
      icon: values.icon ?? meta.icon,
      color: values.color ?? meta.color,
      archived: false,
      createdAt: now,
      updatedAt: now,
    };

    setAccounts((prev) => {
      const next = [...prev, account];
      setOfflineCollection(u, "accounts", next);
      return next;
    });
    persistOp(u, "accounts", id, "set", account as unknown as Record<string, unknown>);
    return id;
  }, [requireUid]);

  const updateAccountRecord = useCallback(async (id: string, values: Partial<AccountValues>) => {
    const u = requireUid();
    const patch = {
      ...values,
      ...(values.name !== undefined ? { name: values.name.trim() } : {}),
      ...(values.openingBalance !== undefined
        ? { openingBalance: Math.round(values.openingBalance) }
        : {}),
      updatedAt: Date.now(),
    };
    setAccounts((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, ...patch } : a));
      setOfflineCollection(u, "accounts", next);
      return next;
    });
    persistOp(u, "accounts", id, "update", patch as Record<string, unknown>);
  }, [requireUid]);

  const deleteAccount = useCallback(async (id: string) => {
    const u = requireUid();
    setAccounts((prev) => {
      const next = prev.filter((a) => a.id !== id);
      setOfflineCollection(u, "accounts", next);
      return next;
    });
    persistOp(u, "accounts", id, "delete");
  }, [requireUid]);

  const addIncome = useCallback(async (values: IncomeValues) => {
    const u = requireUid();
    const id = `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const income: Income = {
      id,
      accountId: values.accountId,
      amount: Math.round(values.amount),
      date: values.date,
      note: cleanOptional(values.note),
      createdAt: Date.now(),
    };

    setIncomes((prev) => {
      const next = [income, ...prev];
      setOfflineCollection(u, "incomes", next);
      return next;
    });
    persistOp(u, "incomes", id, "set", income as unknown as Record<string, unknown>);
    return id;
  }, [requireUid]);

  const deleteIncome = useCallback(async (id: string) => {
    const u = requireUid();
    setIncomes((prev) => {
      const next = prev.filter((i) => i.id !== id);
      setOfflineCollection(u, "incomes", next);
      return next;
    });
    persistOp(u, "incomes", id, "delete");
  }, [requireUid]);

  const addTransfer = useCallback(async (values: TransferValues) => {
    const u = requireUid();
    const id = `trn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const transfer: Transfer = {
      id,
      fromAccountId: values.fromAccountId,
      toAccountId: values.toAccountId,
      amount: Math.round(values.amount),
      date: values.date,
      note: cleanOptional(values.note),
      createdAt: Date.now(),
    };

    setTransfers((prev) => {
      const next = [transfer, ...prev];
      setOfflineCollection(u, "transfers", next);
      return next;
    });
    persistOp(u, "transfers", id, "set", transfer as unknown as Record<string, unknown>);
    return id;
  }, [requireUid]);

  const deleteTransfer = useCallback(async (id: string) => {
    const u = requireUid();
    setTransfers((prev) => {
      const next = prev.filter((t) => t.id !== id);
      setOfflineCollection(u, "transfers", next);
      return next;
    });
    persistOp(u, "transfers", id, "delete");
  }, [requireUid]);

  const hasLocalData =
    hydratedUid === uid &&
    (categories.length > 0 ||
      accounts.length > 0 ||
      expenses.length > 0 ||
      people.length > 0 ||
      groups.length > 0);

  const value = useMemo<DataContextValue>(
    () => ({
      categories: [...categories].sort((a, b) => a.name.localeCompare(b.name)),
      people: [...people].sort((a, b) => a.name.localeCompare(b.name)),
      groups: [...groups].sort((a, b) => a.name.localeCompare(b.name)),
      expenses: [...expenses].sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt
      ),
      settlements: [...settlements].sort((a, b) => b.createdAt - a.createdAt),
      credits: [...credits].sort((a, b) => b.createdAt - a.createdAt),
      accounts: [...accounts].sort((a, b) => a.createdAt - b.createdAt),
      incomes: [...incomes].sort((a, b) => b.createdAt - a.createdAt),
      transfers: [...transfers].sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt
      ),
      // Never block screens on network loading once local cache is hydrated.
      loading: authLoading || (Boolean(uid) && pending > 0 && !hasLocalData),
      error,
      resolveName,
      resolveCategory,
      resolvePerson,
      resolveAccount,
      addCategory,
      updateCategory,
      deleteCategory,
      addPerson,
      updatePerson,
      deletePerson,
      addGroup,
      updateGroup,
      deleteGroup,
      addExpense,
      updateExpense,
      deleteExpense,
      addSettlement,
      deleteSettlement,
      addCredit,
      updateCredit,
      deleteCredit,
      settleCredit,
      addAccount,
      updateAccount: updateAccountRecord,
      deleteAccount,
      addIncome,
      deleteIncome,
      addTransfer,
      deleteTransfer,
    }),
    [
      categories,
      people,
      groups,
      expenses,
      settlements,
      credits,
      accounts,
      incomes,
      transfers,
      authLoading,
      uid,
      pending,
      hasLocalData,
      error,
      resolveName,
      resolveCategory,
      resolvePerson,
      resolveAccount,
      addCategory,
      updateCategory,
      deleteCategory,
      addPerson,
      updatePerson,
      deletePerson,
      addGroup,
      updateGroup,
      deleteGroup,
      addExpense,
      updateExpense,
      deleteExpense,
      addSettlement,
      deleteSettlement,
      addCredit,
      updateCredit,
      deleteCredit,
      settleCredit,
      addAccount,
      updateAccountRecord,
      deleteAccount,
      addIncome,
      deleteIncome,
      addTransfer,
      deleteTransfer,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside <DataProvider>");
  return ctx;
}
