"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  FormField,
  Input,
  Sheet,
  Textarea,
} from "@/components/ui";
import { BellIcon, SendIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth-context";
import {
  markNotificationRead,
  sendNotificationByEmail,
  useNotifications,
} from "@/lib/notifications";
import { useToast } from "@/components/toast";
import { friendlyError } from "@/lib/errors";

type NotificationTab = "inbox" | "sent";

function formatTimestamp(ts: number): string {
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationsPage() {
  const { user, profile } = useAuth();
  const { inbox, sent, unreadCount } = useNotifications();
  const { toast } = useToast();

  const [tab, setTab] = useState<NotificationTab>("inbox");
  const [composeOpen, setComposeOpen] = useState(false);
  const [toEmail, setToEmail] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const items = tab === "inbox" ? inbox : sent;

  const onSend = async () => {
    if (!user?.uid || !user.email) {
      toast("You must be signed in to send notifications.", "error");
      return;
    }
    setSending(true);
    try {
      await sendNotificationByEmail({
        fromUid: user.uid,
        fromEmail: user.email,
        fromName: profile?.name ?? user.displayName ?? user.email.split("@")[0] ?? "You",
        toEmail,
        title,
        message,
      });
      toast("Notification sent!", "success");
      setToEmail("");
      setTitle("");
      setMessage("");
      setComposeOpen(false);
      setTab("sent");
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      setSending(false);
    }
  };

  const onOpenNotification = async (id: string, read: boolean) => {
    if (tab !== "inbox" || read || !user?.uid) return;
    await markNotificationRead(user.uid, id);
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 pb-28">
      <PageHeader
        title="Notifications"
        subtitle="Send messages to Expenza users by email"
        back="/dashboard"
        actions={
          <Button size="sm" onClick={() => setComposeOpen(true)}>
            <SendIcon className="h-4 w-4" /> Send
          </Button>
        }
      />

      <div className="flex gap-2">
        <Chip active={tab === "inbox"} onClick={() => setTab("inbox")}>
          Inbox {unreadCount > 0 ? `(${unreadCount})` : ""}
        </Chip>
        <Chip active={tab === "sent"} onClick={() => setTab("sent")}>
          Sent ({sent.length})
        </Chip>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<BellIcon className="h-10 w-10 text-brand" />}
          title={tab === "inbox" ? "No notifications yet" : "No sent messages yet"}
          description={
            tab === "inbox"
              ? "Messages sent to your email by other Expenza users will appear here."
              : "Send a notification to any registered Expenza user using their email address."
          }
          action={
            <Button onClick={() => setComposeOpen(true)}>
              <SendIcon className="h-4 w-4" /> Send notification
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isInbox = tab === "inbox";
            const counterpartLabel = isInbox ? item.fromName || item.fromEmail : item.toEmail;
            const counterpartSub = isInbox ? item.fromEmail : "Sent";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => void onOpenNotification(item.id, item.read)}
                className="w-full text-left"
              >
                <Card className="flex items-start gap-3 p-4">
                  <Avatar name={counterpartLabel} size={42} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-semibold text-foreground">
                        {counterpartLabel}
                      </p>
                      <span className="shrink-0 text-[11px] font-semibold text-foreground/50">
                        {formatTimestamp(item.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs text-foreground/55">{counterpartSub}</span>
                      {isInbox && !item.read && <Badge tone="brand">New</Badge>}
                    </div>
                    {item.title && (
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                    )}
                    <p className="text-sm text-foreground/80 whitespace-pre-wrap break-words">
                      {item.message}
                    </p>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}

      <Sheet
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Send notification"
        footer={
          <Button fullWidth loading={sending} disabled={sending} onClick={onSend}>
            <SendIcon className="h-4 w-4" /> Send message
          </Button>
        }
      >
        <div className="space-y-4">
          <FormField
            label="Recipient email"
            hint="Enter the email of an existing Expenza user."
          >
            <Input
              type="email"
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              placeholder="friend@example.com"
              autoComplete="email"
            />
          </FormField>

          <FormField label="Title (optional)">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Payment reminder"
              maxLength={80}
            />
          </FormField>

          <FormField label="Message">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message..."
              maxLength={500}
            />
          </FormField>
        </div>
      </Sheet>
    </div>
  );
}
