/**
 * Semantic names for the app's illustrated icon set.
 *
 * Category and account icons are persisted in Firestore as these stable keys.
 * `resolveIllustrationName` also understands the emoji strings used by older
 * records, so existing users do not need a data migration.
 */

export const CATEGORY_ICON_OPTIONS = [
  { name: "food", label: "Food" },
  { name: "groceries", label: "Groceries" },
  { name: "transport", label: "Transport" },
  { name: "shopping", label: "Shopping" },
  { name: "bills", label: "Bills" },
  { name: "rent", label: "Rent" },
  { name: "health", label: "Health" },
  { name: "entertainment", label: "Entertainment" },
  { name: "education", label: "Education" },
  { name: "travel", label: "Travel" },
  { name: "other", label: "Other" },
  { name: "coffee", label: "Coffee" },
  { name: "pizza", label: "Pizza" },
  { name: "fuel", label: "Fuel" },
  { name: "bus", label: "Bus" },
  { name: "utilities", label: "Utilities" },
  { name: "phone", label: "Phone" },
  { name: "gifts", label: "Gifts" },
  { name: "work", label: "Work" },
  { name: "fitness", label: "Fitness" },
  { name: "pets", label: "Pets" },
  { name: "clothing", label: "Clothing" },
  { name: "gaming", label: "Gaming" },
  { name: "personal-care", label: "Personal care" },
  { name: "beauty", label: "Beauty" },
  { name: "card", label: "Card" },
  { name: "school", label: "School" },
  { name: "cleaning", label: "Cleaning" },
  { name: "charity", label: "Charity" },
] as const;

export const ACCOUNT_ICON_OPTIONS = [
  { name: "cash", label: "Cash" },
  { name: "wallet", label: "Wallet" },
  { name: "savings", label: "Savings" },
  { name: "card", label: "Card" },
  { name: "money", label: "Money" },
  { name: "coin", label: "Coins" },
  { name: "phone", label: "Mobile" },
  { name: "atm", label: "ATM" },
  { name: "bills", label: "Receipt" },
  { name: "gifts", label: "Gift" },
] as const;

/** Icons used by empty states, status cards and other non-category UI. */
export const SYSTEM_ICON_NAMES = [
  "group",
  "group-add",
  "person",
  "search",
  "not-found",
  "report",
  "offline",
  "install",
  "installed",
  "warning",
  "edit",
  "success",
] as const;

export type CategoryIconName = (typeof CATEGORY_ICON_OPTIONS)[number]["name"];
export type AccountIconName = (typeof ACCOUNT_ICON_OPTIONS)[number]["name"];
export type SystemIconName = (typeof SYSTEM_ICON_NAMES)[number];

export type IllustrationName =
  | CategoryIconName
  | AccountIconName
  | SystemIconName;

const ILLUSTRATION_NAMES = new Set<string>([
  ...CATEGORY_ICON_OPTIONS.map((option) => option.name),
  ...ACCOUNT_ICON_OPTIONS.map((option) => option.name),
  ...SYSTEM_ICON_NAMES,
]);

/**
 * Emoji values written by older versions of the app. Keys are normalised by
 * stripping the emoji variation selector (U+FE0F) before lookup.
 */
const LEGACY_EMOJI_ICONS: Record<string, IllustrationName> = {
  "🍔": "food",
  "🛒": "groceries",
  "🚕": "transport",
  "🚗": "transport",
  "🛍": "shopping",
  "🧾": "bills",
  "🏠": "rent",
  "💊": "health",
  "🎬": "entertainment",
  "📚": "education",
  "✈": "travel",
  "📦": "other",
  "☕": "coffee",
  "🍕": "pizza",
  "⛽": "fuel",
  "🚌": "bus",
  "💡": "utilities",
  "📱": "phone",
  "🎁": "gifts",
  "💼": "work",
  "🏋": "fitness",
  "🐶": "pets",
  "🐾": "pets",
  "👕": "clothing",
  "🎮": "gaming",
  "✂": "personal-care",
  "💄": "beauty",
  "💳": "card",
  "🎓": "school",
  "🧹": "cleaning",
  "❤": "charity",
  "💵": "cash",
  "👛": "wallet",
  "🏦": "savings",
  "💰": "money",
  "🪙": "coin",
  "🏧": "atm",
};

function normalizeIconValue(value: string): string {
  return value.trim().replace(/\uFE0F/g, "");
}

/**
 * Resolve a stored `icon` value (new semantic key or legacy emoji) to a key in
 * the illustration registry. Unknown values fall back to the generic icon.
 */
export function resolveIllustrationName(
  icon: string | null | undefined
): IllustrationName {
  const value = normalizeIconValue(icon ?? "");
  if (ILLUSTRATION_NAMES.has(value)) return value as IllustrationName;
  return LEGACY_EMOJI_ICONS[value] ?? "other";
}
