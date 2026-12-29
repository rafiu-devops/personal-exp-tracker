"use client";

import { useState } from "react";
import { Button, FormField, Input, Sheet } from "@/components/ui";
import {
  ArrowLeftIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";
import { Illustration } from "@/components/illustrations";
import { CATEGORY_COLOR_CHOICES } from "@/lib/categories";
import {
  CATEGORY_ICON_OPTIONS,
  resolveIllustrationName,
} from "@/lib/illustrations";
import { useData } from "@/lib/data-context";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";
import { cn } from "@/lib/cn";
import type { Category } from "@/lib/types";

type View = "list" | "form" | "confirm";

/**
 * Category management, opened from the Expenses screen. The sheet switches
 * between the category list, the add/edit form and the delete confirmation so
 * only one sheet is ever mounted.
 */
export function CategoryManager({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { categories, addCategory, updateCategory, deleteCategory } = useData();
  const { toast } = useToast();

  const [view, setView] = useState<View>("list");
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string>(CATEGORY_ICON_OPTIONS[0].name);
  const [color, setColor] = useState(CATEGORY_COLOR_CHOICES[0]);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const close = () => {
    setView("list");
    setEditing(null);
    setConfirming(null);
    onClose();
  };

  const startNew = () => {
    setEditing(null);
    setName("");
    setIcon(CATEGORY_ICON_OPTIONS[0].name);
    setColor(CATEGORY_COLOR_CHOICES[0]);
    setView("form");
  };

  const startEdit = (category: Category) => {
    setEditing(category);
    setName(category.name);
    setIcon(resolveIllustrationName(category.icon));
    setColor(category.color);
    setView("form");
  };

  const save = async () => {
    if (!name.trim()) {
      toast("Enter a category name", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateCategory(editing.id, {
          name: name.trim(),
          icon,
          color,
        });
        toast("Category updated", "success");
      } else {
        await addCategory({ name: name.trim(), icon, color });
        toast("Category added", "success");
      }
      setEditing(null);
      setView("list");
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirming) return;
    setDeleting(true);
    try {
      await deleteCategory(confirming.id);
      toast("Category deleted", "success");
      setConfirming(null);
      setView("list");
    } catch {
      toast("Could not delete the category", "error");
    } finally {
      setDeleting(false);
    }
  };

  const title =
    view === "form"
      ? editing
        ? "Edit category"
        : "New category"
      : view === "confirm"
        ? "Delete category?"
        : "Categories";

  const footer =
    view === "list" ? (
      <Button fullWidth onClick={startNew}>
        <PlusIcon className="h-4 w-4" />
        Add category
      </Button>
    ) : view === "form" ? (
      <Button fullWidth loading={saving} onClick={save}>
        {editing ? "Save changes" : "Add category"}
      </Button>
    ) : (
      <div className="flex gap-3">
        <Button variant="secondary" fullWidth onClick={() => setView("list")}>
          Cancel
        </Button>
        <Button variant="danger" fullWidth loading={deleting} onClick={remove}>
          Delete
        </Button>
      </div>
    );

  const backToList = (
    <button
      type="button"
      onClick={() => setView("list")}
      className="inline-flex items-center gap-1 text-xs font-semibold text-foreground/50 transition hover:text-foreground"
    >
      <ArrowLeftIcon className="h-3.5 w-3.5" />
      Back to categories
    </button>
  );

  return (
    <Sheet open={open} onClose={close} title={title} footer={footer}>
      {view === "list" && (
        <div className="space-y-1">
          {categories.length === 0 ? (
            <p className="py-6 text-center text-sm text-foreground/55">
              No categories yet. Add one to start organising expenses.
            </p>
          ) : (
            categories.map((category) => (
              <div
                key={category.id}
                className="flex items-center gap-3 rounded-[24px] px-1 py-2"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[24px]"
                  style={{ background: `${category.color}22` }}
                >
                  <Illustration name={category.icon} size={22} />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {category.name}
                </span>
                {category.isDefault && (
                  <span className="text-[10px] text-foreground/40">default</span>
                )}
                <button
                  type="button"
                  onClick={() => startEdit(category)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/60 transition hover:bg-surface-muted"
                  aria-label={`Edit ${category.name}`}
                >
                  <EditIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirming(category);
                    setView("confirm");
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-negative transition hover:bg-negative/10"
                  aria-label={`Delete ${category.name}`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {view === "form" && (
        <div className="space-y-4">
          {backToList}
          <FormField label="Name">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Coffee"
              maxLength={40}
            />
          </FormField>
          <div>
            <p className="mb-2 text-sm font-medium text-foreground/70">Icon</p>
            <div className="grid grid-cols-6 gap-1.5">
              {CATEGORY_ICON_OPTIONS.map((option) => (
                <button
                  key={option.name}
                  type="button"
                  onClick={() => setIcon(option.name)}
                  title={option.label}
                  aria-label={option.label}
                  aria-pressed={icon === option.name}
                  className={cn(
                    "flex h-10 items-center justify-center rounded-[24px] border-0 transition",
                    icon === option.name
                      ? "border-0 bg-brand/10"
                      : "border-0 bg-surface-muted hover:bg-surface"
                  )}
                >
                  <Illustration name={option.name} size={22} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-foreground/70">Colour</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_CHOICES.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => setColor(choice)}
                  aria-label={`Colour ${choice}`}
                  aria-pressed={color === choice}
                  className={cn(
                    "h-8 w-8 rounded-full shadow-clay-inset shadow-clay-inset transition",
                    color === choice ? "shadow-clay-inset shadow-clay-inset" : ""
                  )}
                  style={{ background: choice }}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-[20px] bg-surface-muted p-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-[24px]"
              style={{ background: `${color}22` }}
            >
              <Illustration name={icon} size={24} />
            </span>
            <span className="text-sm font-medium">{name || "Preview"}</span>
          </div>
        </div>
      )}

      {view === "confirm" && (
        <div className="space-y-4">
          {backToList}
          <p className="text-sm text-foreground/70">
            Delete <strong>{confirming?.name}</strong>? Past expenses keep their
            category name. New expenses won&apos;t show this category.
          </p>
        </div>
      )}
    </Sheet>
  );
}

