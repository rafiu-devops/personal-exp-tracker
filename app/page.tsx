"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { useAuth } from "@/lib/auth-context";
import { ExpenzaSplashScreen } from "@/components/splash-screen";
import { LoginScreen } from "@/components/login-screen";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [showLogin, setShowLogin] = useState(false);
  const [splashUser, setSplashUser] = useState<import("@/lib/auth-context").AuthUser | null>(null);

  const handleSplashComplete = useCallback((nextUser: import("@/lib/auth-context").AuthUser | null) => {
    setSplashUser(nextUser);
    // Signed in: hand over to the app shell. Signed out: show LoginScreen
    // in the same AnimatePresence tree so the shared brand elements travel.
    if (nextUser) {
      router.replace("/dashboard");
    } else {
      setShowLogin(true);
    }
  }, [router]);

  // If auth resolves while we're already showing the login screen and a user
  // appears (e.g. offline session restored), go straight to the dashboard.
  useEffect(() => {
    if (!loading && user && showLogin) {
      router.replace("/dashboard");
    }
  }, [loading, user, showLogin, router]);

  return (
    <AnimatePresence mode="wait">
      {!showLogin ? (
        <ExpenzaSplashScreen
          key="splash"
          authResolved={!loading}
          user={user}
          onComplete={handleSplashComplete}
        />
      ) : (
        <LoginScreen key="login" onSignInComplete={() => router.replace("/dashboard")} />
      )}
    </AnimatePresence>
  );
}

