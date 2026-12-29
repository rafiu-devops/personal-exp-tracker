"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, EmptyState } from "@/components/ui";
import { Illustration } from "@/components/illustrations";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-md">
        <EmptyState
          icon={<Illustration name="warning" size={44} />}
          title="Something went wrong"
          description="This screen ran into an unexpected problem. Your saved data is safe."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={reset}>Try again</Button>
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center rounded-[20px] bg-surface px-5 text-sm font-semibold text-foreground shadow-clay"
              >
                Dashboard
              </Link>
            </div>
          }
        />
      </div>
    </div>
  );
}
