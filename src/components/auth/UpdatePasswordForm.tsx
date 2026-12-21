'use client';

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { passwordLinkUsed } from "@/services/api/accountSignIn";

// Helper to extract tokens from URL (handles both hash and query params)
function extractTokensFromUrl(): {
  accessToken: string | null;
  refreshToken: string | null;
  code: string | null;
  type: string | null;
} {
  if (typeof window === 'undefined') {
    return { accessToken: null, refreshToken: null, code: null, type: null };
  }

  // Check hash first (Supabase password reset uses this)
  const hash = window.location.hash;
  let hashParams: URLSearchParams | null = null;
  
  if (hash && hash.length > 1) {
    try {
      hashParams = new URLSearchParams(hash.substring(1));
    } catch (e) {
      console.warn("[UpdatePassword] Failed to parse hash:", e);
    }
  }

  // Check query params (fallback)
  const searchParams = new URLSearchParams(window.location.search);

  return {
    accessToken: hashParams?.get('access_token') || null,
    refreshToken: hashParams?.get('refresh_token') || null,
    code: searchParams.get('code') || null,
    type: hashParams?.get('type') || searchParams.get('type') || null,
  };
}

function bounceToReset(push: (href: string) => void, delayMs: number) {
  setTimeout(() => push("/reset-password"), delayMs);
}

function sessionErrorText(message: string | undefined) {
  if (message?.includes("expired") || message?.includes("invalid")) {
    return "This reset link has expired or is invalid. Please request a new one.";
  }
  return `Invalid reset link: ${message}. Please request a new one.`;
}

async function openHashSession(
  supabase: ReturnType<typeof createClient>,
  accessToken: string,
  refreshToken: string,
  push: (href: string) => void,
) {
  try {
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) {
      console.error("[UpdatePassword] Error setting session:", error);
      toast.error(sessionErrorText(error.message));
      bounceToReset(push, 2000);
      return false;
    }
    if (data.session) {
      window.history.replaceState({}, "", "/update-password");
      return true;
    }
    toast.error("Session was not created. Please try requesting a new reset link.");
    bounceToReset(push, 2000);
    return false;
  } catch (setSessionError: unknown) {
    const errorMsg = setSessionError instanceof Error ? setSessionError.message : "Unknown error";
    toast.error(`Failed to set session: ${errorMsg}. Please try requesting a new reset link.`);
    bounceToReset(push, 2000);
    return false;
  }
}

async function openCodeSession(
  supabase: ReturnType<typeof createClient>,
  code: string,
  type: string | null,
  searchType: string | null,
  push: (href: string) => void,
) {
  if (type === "recovery" || searchType === "recovery") {
    console.log("[UpdatePassword] Password recovery code detected");
  }
  console.log("[UpdatePassword] Exchanging code for session");
  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[UpdatePassword] Error exchanging code:", error);
      toast.error(`Invalid or expired reset link: ${error.message}. Please request a new one.`);
      bounceToReset(push, 2000);
      return false;
    }
    if (!data.session) return false;
    console.log("[UpdatePassword] Session obtained from code, user:", data.session.user.email);
    window.history.replaceState({}, "", "/update-password");
    return true;
  } catch (exchangeError) {
    console.error("[UpdatePassword] Exception exchanging code:", exchangeError);
    toast.error("Failed to exchange code. Please try requesting a new reset link.");
    bounceToReset(push, 2000);
    return false;
  }
}

async function pollResetSession(
  supabase: ReturnType<typeof createClient>,
  cancelled: () => boolean,
  push: (href: string) => void,
) {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (cancelled()) return false;
    if (attempt > 0) await new Promise((r) => setTimeout(r, 400));
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled()) return false;
      if (session) {
        if (window.location.hash || window.location.search) {
          window.history.replaceState({}, "", "/update-password");
        }
        return true;
      }
    } catch {
      // Auth session missing / not ready yet; retry
    }
  }
  if (cancelled()) return false;
  toast.error("Verification is taking longer than usual. Please wait a moment or request a new reset link.");
  bounceToReset(push, 4000);
  return false;
}

async function openResetSession(
  supabase: ReturnType<typeof createClient>,
  searchParams: ReturnType<typeof useSearchParams>,
  cancelled: () => boolean,
  push: (href: string) => void,
) {
  const { accessToken, refreshToken, code, type } = extractTokensFromUrl();
  if (code && !accessToken) {
    const typeQuery = type ? `&type=${encodeURIComponent(type)}` : "";
    window.location.replace(`/auth/callback?code=${encodeURIComponent(code)}${typeQuery}`);
    return false;
  }
  if (accessToken && refreshToken) return openHashSession(supabase, accessToken, refreshToken, push);
  if (code && await openCodeSession(supabase, code, type, searchParams.get("type"), push)) return true;
  if (code) return false;
  return pollResetSession(supabase, cancelled, push);
}

function failResetCheck(error: unknown, push: (href: string) => void, stopChecking: () => void) {
  console.error("Error handling password reset:", error);
  const msg = error instanceof Error ? error.message : String(error);
  const isNetwork = msg === "Load failed" || msg === "Failed to fetch" || msg.includes("network");
  toast.error(isNetwork
    ? "Network error. Check your connection and refresh the page."
    : "Error verifying reset link. Please try requesting a new one.");
  stopChecking();
  bounceToReset(push, 2000);
}

function passwordsMatch(password: string, confirmPassword: string) {
  if (password.length < 6) {
    toast.error("Password must be at least 6 characters");
    return false;
  }
  if (password !== confirmPassword) {
    toast.error("Passwords do not match");
    return false;
  }
  return true;
}

function isSessionProblem(message: string | undefined) {
  return Boolean(message?.includes("session") || message?.includes("Auth session missing") || message?.toLowerCase().includes("jwt"));
}

async function saveNewPassword(
  supabase: ReturnType<typeof createClient>,
  password: string,
  push: (href: string) => void,
) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error && isSessionProblem(error.message)) {
    toast.error("Your reset link session expired. Please request a new link and try again.");
    bounceToReset(push, 2000);
    return;
  }
  if (error) {
    toast.error(error.message || "Failed to update password");
    return;
  }
  toast.success("Password updated. Redirecting you to sign in with your new password.");
  await passwordLinkUsed();
  await supabase.auth.signOut();
  setTimeout(() => push("/login"), 1500);
}

function reportUpdateFailure(err: unknown, push: (href: string) => void) {
  console.error("[UpdatePassword] Error updating password:", err);
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes("Auth session missing") || message.toLowerCase().includes("session")) {
    toast.error("Your reset link session expired. Please request a new link and try again.");
    bounceToReset(push, 2000);
    return;
  }
  const network = message === "Load failed" || message === "Failed to fetch" || message.includes("NetworkError") || message.includes("network");
  toast.error(network
    ? "Network error. Check your connection and try again. If the problem continues, try again in a few minutes."
    : message || "An unexpected error occurred");
}

export default function UpdatePasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;
    // Set up auth state change listener so the form appears as soon as session is ready (no button click)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (session && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        setCheckingSession(false);
        if (window.location.hash || window.location.search) {
          window.history.replaceState({}, '', '/update-password');
        }
      }
    });

    // Supabase: "Call initialize() when checking for an auth redirect (password recovery, etc.)"
    // so the client can restore session from the URL.
    const handlePasswordReset = async () => {
      try {
        await supabase.auth.initialize();
        if (cancelled) return;
        const ready = await openResetSession(supabase, searchParams, () => cancelled, router.push);
        if (ready) setCheckingSession(false);
      } catch (error: unknown) {
        failResetCheck(error, router.push, () => setCheckingSession(false));
      }
    };

    // Run as soon as the component mounts so the form appears without clicking anything
    handlePasswordReset();

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [supabase, router, searchParams]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordsMatch(password, confirmPassword)) return;
    setLoading(true);
    try {
      await saveNewPassword(supabase, password, router.push);
    } catch (err: unknown) {
      reportUpdateFailure(err, router.push);
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-muted-foreground">Verifying your link...</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h2 className="mb-4 text-lg font-semibold">Set new password</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        You’ll sign in with this password on the next page.
      </p>
      <form onSubmit={handleUpdate} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium">New Password</label>
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="Enter new password (min. 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
            minLength={6}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Confirm Password</label>
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={loading}
            minLength={6}
          />
        </div>
        <Button
          type="submit"
          className="w-full"
          disabled={loading}
        >
          {loading ? "Updating..." : "Update Password"}
        </Button>
      </form>

      <div className="mt-4 text-center text-sm">
        <Link href="/login" className="text-orange-500 hover:underline">
          Back to login
        </Link>
      </div>
    </Card>
  );
}
