"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { takeAfterSignIn } from "@/lib/auth/startOAuth";
import LoadingState from "@/components/willab/LoadingState";
import type { Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { consumeOAuthFromPwa, isStandalonePwa } from "@/lib/pwa";

/**
 * Client-side OAuth callback completer.
 *
 * /auth/callback (route.ts) used to handle the exchange server-side, but
 * Supabase's server client kept silently failing to persist the session
 * cookie (`exchangeCodeForSession` returned `{session: null, error: null}`
 * on Vercel — only the PKCE code-verifier cookie made it back to the
 * browser, never the actual `sb-…-auth-token`).
 *
 * Doing the exchange in the browser side-steps every cookie-API quirk:
 * supabase-js's browser client stores the PKCE verifier in localStorage
 * during OAuth init and can recover it from there at exchange time
 * without depending on cookie round-trips.
 *
 * Recovery flows still go through the server-side route handler — only
 * OAuth (LinkedIn etc.) redirects here.
 */

// Never statically prerender — the page depends entirely on runtime
// URL params (?code=...&state=...) and browser-side localStorage (the
// PKCE verifier). Without this, Next.js fails the build with
// "useSearchParams() should be wrapped in a suspense boundary".
export const dynamic = "force-dynamic";

async function sessionAfterInit(supabase: ReturnType<typeof createClient>) {
  const { error: initError } = await supabase.auth.initialize();
  let session: Session | null = null;
  try {
    const { data: probe } = await supabase.auth.getSession();
    session = probe?.session ?? null;
  } catch {
    /* non-fatal — fall through to error path below */
  }
  return { initError, session };
}

async function finishOAuth(code: string): Promise<{ session: Session | null; detail: string }> {
  const supabase = createClient();
  // ONE exchange, not two (2026-09-26). The browser client exchanges the
  // `?code=` by itself while it starts up. Wait for that, and exchange here
  // only when start-up did not try.
  const started = await sessionAfterInit(supabase);
  let error = started.initError;
  let session = started.session;
  if (!session && !started.initError) {
    const exchanged = await supabase.auth.exchangeCodeForSession(code);
    session = exchanged.data?.session ?? null;
    error = exchanged.error;
  }
  // eslint-disable-next-line no-console
  console.log("[oauth-complete] exchange:", {
    hasError: !!error,
    errorMessage: error?.message,
    proceeding: !!session,
  });
  return { session, detail: error?.message ?? "no_session_returned" };
}

async function confirmServerSession() {
  try {
    await fetch("/api/auth/confirm-session", { method: "POST", credentials: "include" });
  } catch {
    /* non-fatal — client-side session is established either way */
  }
  await new Promise((r) => setTimeout(r, 200));
}

function OAuthCompleteInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Bug 3: an OAuth launched from the installed PWA can complete here in a
  // SEPARATE browser tab. When so, show a "head back to the app" message instead
  // of silently redirecting to /chat in the wrong context.
  const [returnToApp, setReturnToApp] = useState(false);

  // Guard against double-fire. React StrictMode mounts effects twice
  // in development, and Next.js Suspense + force-dynamic can produce
  // similar duplicate runs on Vercel. The previous version was
  // calling exchangeCodeForSession twice — first call succeeded and
  // consumed the PKCE verifier (session cookies were written!), but
  // the second call failed with "PKCE code verifier not found in
  // storage". The page treated the second call's error as fatal and
  // redirected to /login, even though the first call had already
  // signed the user in. Verified in browser cookies: chunked
  // sb-…-auth-token.0/.1/.2 cookies were present despite the apparent
  // failure.
  const hasRunRef = useRef(false);

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    const run = async () => {
      const code = searchParams?.get("code");
      const next = searchParams?.get("next") || takeAfterSignIn() || "/chat";
      if (!code) {
        setErrorMessage("Missing OAuth authorization code.");
        setTimeout(() => router.replace("/login?error=oauth_failed&detail=missing_code"), 1500);
        return;
      }
      const outcome = await finishOAuth(code);
      if (!outcome.session) {
        router.replace(`/login?error=oauth_failed&detail=${encodeURIComponent(outcome.detail).slice(0, 200)}`);
        return;
      }
      await confirmServerSession();
      if (consumeOAuthFromPwa() && !isStandalonePwa()) {
        setReturnToApp(true);
        return;
      }
      router.replace(next);
    };

    void run();
  }, [router, searchParams]);

  if (returnToApp) {
    return (
      <main className="flex min-h-full items-center justify-center bg-background p-6">
        <div className="max-w-sm text-center">
          <p className="text-base font-semibold text-foreground">
            You&apos;re signed in
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            You can head back to the WillpowerLab app now to pick up where you
            left off.
          </p>
        </div>
      </main>
    );
  }

  if (errorMessage) {
    return (
      <main className="flex min-h-full items-center justify-center bg-background p-6">
        <p
          className="max-w-sm text-center text-sm text-muted-foreground"
          role="alert"
        >
          {errorMessage}
        </p>
      </main>
    );
  }

  return <LoadingState placement="viewport" label="Signing you in" />;
}

/**
 * Suspense wrapper required by Next.js for any client component that
 * calls `useSearchParams()` — the inner component bails out of
 * static rendering, and the boundary lets the build emit a placeholder
 * fallback while the real component hydrates.
 */
export default function OAuthCompletePage() {
  return (
    <Suspense
      fallback={
        <LoadingState placement="viewport" label="Signing you in" />
      }
    >
      <OAuthCompleteInner />
    </Suspense>
  );
}
