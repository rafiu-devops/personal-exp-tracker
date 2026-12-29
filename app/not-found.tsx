import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { Illustration } from "@/components/illustrations";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-md">
        <EmptyState
          icon={<Illustration name="not-found" size={44} />}
          title="Page not found"
          description="We couldn't find that screen. Head back to your dashboard to keep tracking."
          action={
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center rounded-[20px] bg-[var(--brand-gradient)] px-5 text-sm font-semibold text-brand-foreground shadow-clay-primary"
            >
              Back to dashboard
            </Link>
          }
        />
      </div>
    </div>
  );
}
