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
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { deleteField, doc, setDoc } from "firebase/firestore";
import { getDb, getFirebaseAuth, getGoogleAuthProvider, isFirebaseConfigured } from "./firebase";
import { ensureUserProfile, profileFromUser, stripUndefined } from "./firestore";
import { isOnline } from "./online";
import { friendlyError } from "./errors";
import type { UserProfile } from "./types";
import {
  clearOfflineSession,
  flushPendingOps,
  getOfflineSession,
  purgeLegacyPendingSync,
  saveOfflineAccount,
  setOfflineSession,
} from "./offline-storage";

const PROFILE_CACHE_PREFIX = "mm.profile.";

/** Locally cached profile so the app can render instantly before Firestore loads. */
function readCachedProfile(uid: string): UserProfile | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_PREFIX + uid);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function writeCachedProfile(profile: UserProfile) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(PROFILE_CACHE_PREFIX + profile.uid, JSON.stringify(profile));
  } catch {
    // Ignore quota / private-mode failures.
  }
}

function clearCachedProfile(uid: string) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(PROFILE_CACHE_PREFIX + uid);
  } catch {
    // Ignore.
  }
}

export type AuthUser =
  | User
  | {
      uid: string;
      email: string | null;
      displayName: string | null;
      photoURL?: string | null;
      isOffline?: boolean;
    };

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  loadedProfile: boolean;
  configured: boolean;
  isOfflineUser: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateAccount: (
    patch: Partial<Pick<UserProfile, "name" | "currency" | "photoURL">>
  ) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Always start empty so SSR and initial client hydration match 100%.
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadedProfile, setLoadedProfile] = useState(false);
  const configured = isFirebaseConfigured();

  // Loading a profile is best-effort and must never block the app shell.
  const loadProfile = useCallback(async (nextUser: User) => {
    const cached = readCachedProfile(nextUser.uid);
    if (!isOnline() && cached) {
      setProfile(cached);
      setLoadedProfile(true);
      return;
    }
    try {
      const p = await ensureUserProfile(nextUser);
      setProfile(p);
      writeCachedProfile(p);
    } catch (error) {
      console.error("Failed to load profile", error);
      setProfile((prev) => prev ?? cached ?? profileFromUser(nextUser));
    } finally {
      setLoadedProfile(true);
    }
  }, []);

  useEffect(() => {
    // Clean up any legacy plaintext password queue from older app versions.
    purgeLegacyPendingSync();

    // Hydrate cached session immediately so the app feels instant offline & online.
    const cachedSession = getOfflineSession();
    if (cachedSession) {
      setUser(cachedSession);
      const cachedProfile = readCachedProfile(cachedSession.uid);
      if (cachedProfile) setProfile(cachedProfile);
      setLoadedProfile(Boolean(cachedProfile));
      setLoading(false);
    }

    if (!configured) {
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();

    // Check for result from redirect sign-in (fallback for mobile/popups)
    if (isOnline()) {
      void getRedirectResult(auth)
        .then((result) => {
          if (result?.user) {
            void loadProfile(result.user);
          }
        })
        .catch((err) => {
          console.error("Redirect sign-in error:", err);
        });
    }

    // ALWAYS subscribe to Firebase Auth — even offline — because Firebase Auth
    // persists the signed-in user in IndexedDB. Previously we bailed out when
    // !isOnline(), which logged real users out whenever they refreshed offline.
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (nextUser) {
        setUser(nextUser);
        setOfflineSession({
          uid: nextUser.uid,
          email: nextUser.email ?? "",
          displayName: nextUser.displayName ?? nextUser.email?.split("@")[0] ?? "You",
          photoURL: nextUser.photoURL ?? null,
        });
        saveOfflineAccount({
          uid: nextUser.uid,
          email: nextUser.email ?? "",
          name: nextUser.displayName ?? nextUser.email?.split("@")[0] ?? "You",
          createdAt: Date.now(),
        });
        const cached = readCachedProfile(nextUser.uid);
        if (cached) setProfile(cached);
        void loadProfile(nextUser);
        if (isOnline()) {
          void flushPendingOps(nextUser.uid);
        }
      } else {
        // When offline, keep a previously hydrated cached session so a cold
        // offline boot doesn't kick the user out to /login before Auth warms up.
        if (!isOnline()) {
          const fallback = getOfflineSession();
          if (fallback) {
            setUser(fallback);
            const cached = readCachedProfile(fallback.uid);
            if (cached) setProfile(cached);
            setLoadedProfile(Boolean(cached));
            setLoading(false);
            return;
          }
        }
        clearOfflineSession();
        setUser(null);
        setProfile(null);
        setLoadedProfile(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [configured, loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!isOnline()) {
      throw new Error(
        "Connect to the internet once to sign in. Once signed in, the app works fully offline."
      );
    }

    const cred = await signInWithEmailAndPassword(
      getFirebaseAuth(),
      normalizedEmail,
      password
    );

    const displayName = cred.user.displayName || normalizedEmail.split("@")[0] || "You";
    saveOfflineAccount({
      uid: cred.user.uid,
      email: normalizedEmail,
      name: displayName,
      createdAt: Date.now(),
    });
    setOfflineSession({
      uid: cred.user.uid,
      email: normalizedEmail,
      displayName,
      photoURL: cred.user.photoURL ?? null,
    });
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim() || normalizedEmail.split("@")[0] || "You";

    if (!isOnline()) {
      throw new Error(
        "Connect to the internet to create your account. Once signed in, the app works fully offline."
      );
    }

    const cred = await createUserWithEmailAndPassword(
      getFirebaseAuth(),
      normalizedEmail,
      password
    );
    if (trimmedName) {
      await updateProfile(cred.user, { displayName: trimmedName });
    }
    const p = await ensureUserProfile(cred.user);
    setProfile(p);
    writeCachedProfile(p);
    saveOfflineAccount({
      uid: cred.user.uid,
      email: normalizedEmail,
      name: trimmedName,
      createdAt: Date.now(),
    });
    setOfflineSession({
      uid: cred.user.uid,
      email: normalizedEmail,
      displayName: trimmedName,
      photoURL: cred.user.photoURL ?? null,
    });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!isOnline()) {
      throw new Error(
        "Continue with Google requires an active internet connection."
      );
    }
    const auth = getFirebaseAuth();
    const provider = getGoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error: unknown) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code: unknown }).code)
          : "";
      if (code === "auth/popup-blocked" || code === "auth/cancelled-popup-request") {
        await signInWithRedirect(auth, provider);
        return;
      }
      throw error;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    const currentUid = user?.uid;
    clearOfflineSession();
    try {
      const auth = getFirebaseAuth();
      if (auth.currentUser) {
        clearCachedProfile(auth.currentUser.uid);
        await signOut(auth);
      } else if (currentUid) {
        clearCachedProfile(currentUid);
      }
    } catch {
      // Ignore if offline
    }
    setUser(null);
    setProfile(null);
    setLoadedProfile(false);
    setLoading(false);
  }, [user]);

  const refreshProfile = useCallback(async () => {
    const current = getFirebaseAuth().currentUser;
    if (current) {
      const p = await ensureUserProfile(current);
      setProfile(p);
      writeCachedProfile(p);
    } else if (user) {
      const cached = readCachedProfile(user.uid);
      if (cached) setProfile(cached);
    }
  }, [user]);

  const updateAccount = useCallback(
    async (patch: Partial<Pick<UserProfile, "name" | "currency" | "photoURL">>) => {
      const uid = user?.uid;
      if (!uid) throw new Error("Not signed in");

      // Update local state + cache immediately for instant feedback.
      setProfile((prev) => {
        const updated = prev ? { ...prev, ...patch, updatedAt: Date.now() } : prev;
        if (updated) writeCachedProfile(updated);
        return updated;
      });

      const cachedSession = getOfflineSession();
      if (cachedSession && cachedSession.uid === uid) {
        setOfflineSession({
          ...cachedSession,
          ...(patch.name ? { displayName: patch.name } : {}),
          ...(patch.photoURL !== undefined ? { photoURL: patch.photoURL || null } : {}),
        });
      }

      const next: Record<string, unknown> = { ...patch, updatedAt: Date.now() };
      if (patch.photoURL === "") {
        next.photoURL = deleteField();
      }

      if (isOnline() && !uid.startsWith("offline_")) {
        try {
          await setDoc(doc(getDb(), "users", uid), stripUndefined(next), { merge: true });
          const current = getFirebaseAuth().currentUser;
          if (current && (patch.name || patch.photoURL !== undefined)) {
            await updateProfile(current, {
              ...(patch.name ? { displayName: patch.name } : {}),
              ...(patch.photoURL !== undefined ? { photoURL: patch.photoURL || null } : {}),
            });
          }
        } catch (err) {
          console.warn("Online profile update failed, keeping local change", err);
        }
      }
    },
    [user]
  );

  useEffect(() => {
    if (profile) writeCachedProfile(profile);
  }, [profile]);

  const isOfflineUser = Boolean(
    user && (user.uid.startsWith("offline_") || ("isOffline" in user && user.isOffline))
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      loadedProfile,
      configured,
      isOfflineUser,
      signIn,
      signUp,
      signInWithGoogle,
      signOutUser,
      updateAccount,
      refreshProfile,
    }),
    [
      user,
      profile,
      loading,
      loadedProfile,
      configured,
      isOfflineUser,
      signIn,
      signUp,
      signInWithGoogle,
      signOutUser,
      updateAccount,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export { friendlyError };
