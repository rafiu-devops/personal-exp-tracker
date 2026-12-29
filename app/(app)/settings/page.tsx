"use client";

import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Avatar,
  Button,
  Card,
  FormField,
  IconButton,
  Input,
  SectionTitle,
  Select,
  Spinner,
} from "@/components/ui";
import { EditIcon, LogoutIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/clay";
import { InstallApp } from "@/components/pwa/install-app";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";

const CURRENCIES = ["PKR", "USD", "EUR", "GBP", "INR", "AED", "SAR"];

/** Read an image file, centre-crop it to a square and shrink it to a small data URL. */
async function resizeImageToSquare(file: File, size: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported");
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
  bitmap.close?.();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export default function SettingsPage() {
  const { profile, updateAccount, signOutUser } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile?.name) setName(profile.name);
  }, [profile?.name]);

  const saveName = async () => {
    if (!name.trim()) {
      toast("Enter your name", "error");
      return;
    }
    setSavingName(true);
    try {
      await updateAccount({ name: name.trim() });
      toast("Profile updated", "success");
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSavingName(false);
    }
  };

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Choose an image file", "error");
      return;
    }
    setSavingPhoto(true);
    try {
      const dataUrl = await resizeImageToSquare(file, 256);
      await updateAccount({ photoURL: dataUrl });
      toast("Profile photo updated", "success");
    } catch {
      toast("Could not update the photo", "error");
    } finally {
      setSavingPhoto(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removePhoto = async () => {
    setSavingPhoto(true);
    try {
      await updateAccount({ photoURL: "" });
      toast("Profile photo removed", "success");
    } catch {
      toast("Could not remove the photo", "error");
    } finally {
      setSavingPhoto(false);
    }
  };

  const changeCurrency = async (currency: string) => {
    try {
      await updateAccount({ currency });
      toast("Currency updated", "success");
    } catch (error) {
      toast(friendlyError(error), "error");
    }
  };

  return (
    <div className="settings-page space-y-5">
      <PageHeader
        title="Settings"
        actions={
          <IconButton
            label="Sign out"
            onClick={() => setConfirmSignOut(true)}
            className="text-foreground/70 hover:bg-negative/10 hover:text-negative"
          >
            <LogoutIcon className="h-5 w-5" />
          </IconButton>
        }
      />

      <div>
        <SectionTitle title="Profile" />
        <Card className="settings-profile-card space-y-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative shrink-0"
              aria-label="Change profile photo"
            >
              <Avatar name={profile?.name ?? "You"} src={profile?.photoURL} size={72} />
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-0 border-0 bg-brand text-brand-foreground">
                {savingPhoto ? (
                  <Spinner className="h-3 w-3" />
                ) : (
                  <EditIcon className="h-3 w-3" />
                )}
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{profile?.name ?? "You"}</p>
              <p className="truncate text-sm text-foreground/55">{profile?.email}</p>
              <div className="mt-1.5 flex gap-3 text-xs font-semibold">
                <button
                  type="button"
                  className="text-brand"
                  onClick={() => fileRef.current?.click()}
                >
                  {profile?.photoURL ? "Change photo" : "Upload photo"}
                </button>
                {profile?.photoURL && (
                  <button type="button" className="text-negative" onClick={removePhoto}>
                    Remove
                  </button>
                )}
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickPhoto(e.target.files?.[0])}
            />
          </div>
          <FormField label="Display name">
            <div className="flex gap-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
              <Button variant="secondary" loading={savingName} onClick={saveName}>
                Save
              </Button>
            </div>
          </FormField>
          <FormField label="Currency" hint="Used across the app for all amounts.">
            <Select value={profile?.currency ?? "PKR"} onChange={(e) => changeCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </FormField>
        </Card>
      </div>

      <div>
        <SectionTitle title="Install" />
        <InstallApp />
      </div>

      <p className="pt-2 text-center text-xs text-foreground/40">
        Expenza · v1.0 · Smart Expense Tracker
      </p>

      <ConfirmDialog
        open={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        title="Sign out?"
        confirmLabel="Sign out"
        onConfirm={() => {
          setConfirmSignOut(false);
          void signOutUser();
        }}
      >
        <p className="text-sm text-foreground/70">
          Are you sure you want to sign out of Expenza?
        </p>
      </ConfirmDialog>
    </div>
  );
}

