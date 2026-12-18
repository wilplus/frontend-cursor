"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { readSession } from "@/lib/supabase/session";

/** Share account, wallet and sign-out behavior between the blog and chat. */
export type AuthState = "unknown" | "anonymous" | "signed_in";

export interface AppMenuData {
  authState: AuthState;
  /** Drives the coach-only rows (N4). False for everyone else, including
   *  while the profile is still loading — a row that flickers in for a
   *  non-coach is the same leak as one that stays. */
  isCoach: boolean;
  userEmail: string | null;
  /** The account's name from sign-up or Google (its full name), or null. */
  userName: string | null;
  /** The token balance formatted for the menu row, or null when pricing is off
   *  or the balance is unreadable. Derived here so both header mounts show the
   *  same label without either learning how a balance is read or formatted. */
  tokensLabel: string | null;
  loggingOut: boolean;
  logout: () => void;
}

export function useAppMenuData(): AppMenuData {
  const router = useRouter();
  const isCoach = false;
  const supabase = createClient();
  const [authState, setAuthState] = useState<AuthState>("unknown");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  /** Auth identity for the menu. No balance polling lives here any more: the
   *  token wallet owns its own read (useTokenWallet), and the legacy credits
   *  poll against /status is gone with the credits system. */
  useEffect(() => {
    let cancelled = false;

    async function load() {
      // getSession reads the stored session; getUser is a network round trip
      // to Supabase on every screen that mounts the header. The menu only
      // needs who is signed in; the backend verifies the token on every call.
      // The one shared read (session.ts), not a turn of the lock of its own.
      const session = await readSession();
      const user = session?.user;
      if (cancelled) return;
      if (!user) {
        setAuthState("anonymous");
        setUserEmail(null);
        setUserName(null);
        return;
      }
      setAuthState("signed_in");
      setUserEmail(user.email ?? null);
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const name = [meta.full_name, meta.name].find((x) => typeof x === "string" && x.trim());
      setUserName(typeof name === "string" ? name.trim() : null);
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const logout = useCallback(() => {
    setLoggingOut(true);
    void (async () => {
      try {
        await supabase.auth.signOut();
        router.push("/login");
      } catch (err) {
        console.error(err);
        toast.error("Logout failed");
      } finally {
        setLoggingOut(false);
      }
    })();
  }, [supabase, router]);

  const tokensLabel = null;
  return {
    authState,
    isCoach,
    userEmail,
    userName,
    tokensLabel,
    loggingOut,
    logout,
  };
}
