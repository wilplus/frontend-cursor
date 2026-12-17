"use client";

import { useEffect, useState } from "react";
import { isNativeApp } from "@/lib/auth/nativeSignIn";
import { useRouter } from "next/navigation";
import InviteLanding from "@/components/invite/InviteLanding";
import ExampleDrill from "./example-drill/ExampleDrill";
import LoadingState from "@/components/willab/LoadingState";
import {
  hasAcceptedConsentLocally,
} from "@/components/willab/useWillabFlow";
import { useSignedIn } from "@/components/willab/useSignedIn";
import { countFirstVisit } from "@/lib/funnel/firstVisit";

/* -------------------------------------------------------------------------- */
/*  Landing (client half)                                                      */
/*                                                                            */
/*  On the web the landing is the demo for tutors, the same page as           */
/*  /example-drill (founder, 2026-12-17: "make the demo actually the main     */
/*  landing page"). The iPhone app keeps the first page by invitation          */
/*  (backend N471, design B): InviteLanding, with "Sign in", the link field    */
/*  and the waitlist. The server tells the app by its user agent; builds that  */
/*  don't send it are caught here once mounted.                               */
/*                                                                            */
/*  Signed-in visitors are sent straight to /chat: the app is their home, and   */
/*  marketing must never sit in front of it.                                    */
/* -------------------------------------------------------------------------- */

/** Client-only "returning visitor" hint, read synchronously so the very first
 *  post-mount render can already skip the entrance animation. True when the
 *  consent flag was written before, or a Supabase auth token key is present —
 *  either way this browser has been past Welcome, so the breathing-mark intro
 *  should not replay while auth resolves. */
function readReturningHint(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (hasAcceptedConsentLocally()) return true;
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith("sb-") && key.includes("auth-token")) {
        return true;
      }
    }
  } catch {
    /* ignore — treat as first-time */
  }
  return false;
}

export default function LandingClient({ app: appByAgent }: { app: boolean }) {
  const signedIn = useSignedIn();
  const router = useRouter();

  // Lazy initializer: false on the server, the real flag on the client's first
  // render. It is only ACTED on after mount (below), so SSR markup and the
  // hydration pass stay identical — the standard two-pass pattern.
  const [returningHint] = useState(readReturningHint);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // The iPhone app keeps the first page by invitation (backend N471 item 4).
  const app = appByAgent || (mounted && isNativeApp());

  useEffect(() => {
    if (signedIn === true) router.replace("/chat");
    // The first step of a first visit (backend N271).
    else if (signedIn === false && !isNativeApp()) countFirstVisit("landing");
  }, [signedIn, router]);

  // Already signed in: render nothing rather than flash marketing during the
  // redirect. While auth is still resolving (null) the landing shows for
  // anonymous visitors — they are who this page is for — but a RETURNING
  // browser (consent flag / auth token present) gets a neutral instant wait
  // instead, so the entrance animation never flashes before the redirect.
  if (signedIn === true) return null;
  if (mounted && returningHint && signedIn === null) {
    return <LoadingState placement="viewport" />;
  }

  if (!app) return <ExampleDrill />;

  return (
    <main className="bg-background text-foreground">
      <section className="flex min-h-[calc(100dvh-6rem)] flex-col">
        {/* By invitation (backend N471, design B): the link field, not
            "Enter the lab". */}
        <InviteLanding />
      </section>
    </main>
  );
}
