import type { Category } from "./types";

/**
 * Default categories. `icon` stores a semantic illustration key rather than an
 * emoji so the artwork is identical on every platform.
 */
export const DEFAULT_CATEGORIES: Array<
  Pick<Category, "name" | "icon" | "color" | "isDefault">
> = [
  { name: "Food", icon: "food", color: "#f97316", isDefault: true },
  { name: "Groceries", icon: "groceries", color: "#22c55e", isDefault: true },
  { name: "Transport", icon: "transport", color: "#3b82f6", isDefault: true },
  { name: "Shopping", icon: "shopping", color: "#ec4899", isDefault: true },
  { name: "Bills", icon: "bills", color: "#6366f1", isDefault: true },
  { name: "Rent", icon: "rent", color: "#8b5cf6", isDefault: true },
  { name: "Health", icon: "health", color: "#ef4444", isDefault: true },
  { name: "Entertainment", icon: "entertainment", color: "#f59e0b", isDefault: true },
  { name: "Education", icon: "education", color: "#14b8a6", isDefault: true },
  { name: "Travel", icon: "travel", color: "#0ea5e9", isDefault: true },
  { name: "Other", icon: "other", color: "#64748b", isDefault: true },
];

export const CATEGORY_COLOR_CHOICES = [
  "#f97316", "#22c55e", "#3b82f6", "#ec4899", "#6366f1",
  "#8b5cf6", "#ef4444", "#f59e0b", "#14b8a6", "#0ea5e9",
  "#64748b", "#84cc16", "#d946ef", "#06b6d4",
];
