'use client';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import LinkedInAuthButton from "@/components/auth/LinkedInAuthButton";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import { sameSitePath } from "@/lib/auth/sameSitePath";
import WhatsAppAuth, { WHATSAPP_AUTH_COPY, WHATSAPP_SIGNIN, WhatsAppIcon } from "@/components/auth/WhatsAppAuth";
import OtherWays, { OTHER_WAYS_COPY } from "@/components/auth/OtherWays";
import AppleAuthButton from "@/components/auth/AppleAuthButton";
import { INVITE_COPY } from "@/components/invite/inviteCopy";

interface SignupFormProps {
  onSuccess?: () => void;
  /** Skip the provider picker and go straight to the email form. */
  skipProviderPicker?: boolean;
  /** By invitation (backend N471): the waitlist's picker, "Join the waitlist
   *  with:" and the brands' names. */
  waitlist?: boolean;
}

export default function SignupForm({ onSuccess, skipProviderPicker, waitlist }: SignupFormProps = {}) {
  waitlist = waitlist ?? false;
  const router = useRouter();
  const supabase = createClient();
  const [showEmailForm, setShowEmailForm] = useState(!!skipProviderPicker);
  // While WhatsApp sign-up is off, its button opens it from the picker
  // (backend N214); while on, the page opens on the number (N232).
  const [showWhatsApp, setShowWhatsApp] = useState(false);
  // Carry "where to go after" (e.g. the booking page) through to sign-in.
  const [loginHref, setLoginHref] = useState("/login");
  useEffect(() => {
    const back = new URLSearchParams(window.location.search).get("redirectTo");
    if (back) setLoginHref(`/login?redirectTo=${encodeURIComponent(back)}`);
  }, []);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupReady(name, password, confirmPassword, termsAccepted)) return;
    setLoading(true);
    try {
      const created = await createAccount(email, password, name.trim());
      if (!created.ok) {
        refuseSignup(created, loginHref, router.push);
        return;
      }
      await openSignupSession(supabase, created.accessToken, created.refreshToken);
      toast.success("Account created! Redirecting…");
      await confirmSignupSession();
      leaveAfterSignup(onSuccess);
    } catch (err) {
      console.error("Signup exception:", err);
      toast.error(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // The waitlist (backend N471 item 3, signed words): "Join the waitlist
  // with:", then one button per way, named by its brand. Apple's own button
  // in the iPhone app keeps Apple's words, as Apple's rules ask.
  const early = signupEarlyView({
    waitlist, showEmailForm, showWhatsApp, onSuccess, loginHref,
    openEmail: () => setShowEmailForm(true),
    openWhatsApp: () => setShowWhatsApp(true),
    closeWhatsApp: () => setShowWhatsApp(false),
  });
  if (early) return early;

  return (
    <Card className="p-5 sm:p-6">
      {WHATSAPP_SIGNIN ? (
        <h2 className="mb-4 text-base font-semibold">Sign up with email</h2>
      ) : null}
      <form onSubmit={handleSignup} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium">Name</label>
          <Input
            type="text"
            autoComplete="name"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Email</label>
          <Input
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Password</label>
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">
            Confirm Password
          </label>
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        {/* Legal consent checkbox — required before account creation.
            Gating the submit button ensures the user actively ticks the box
            before any data is sent; the backend validates terms_accepted=true
            as a second, server-side enforcement layer. */}
        <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3">
          <input
            id="terms"
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            disabled={loading}
            required
            aria-required="true"
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-primary"
          />
          <label
            htmlFor="terms"
            className="cursor-pointer text-sm leading-snug text-muted-foreground"
          >
            I have read and agree to the{" "}
            <Link
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline underline-offset-2 hover:no-underline"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline underline-offset-2 hover:no-underline"
            >
              Privacy Policy
            </Link>
            .
          </label>
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={loading || !termsAccepted}
        >
          {loading ? "Creating account…" : "Sign up"}
        </Button>
      </form>

      <button
        type="button"
        onClick={() => setShowEmailForm(false)}
        className="mt-3 block w-full text-center text-sm text-muted-foreground hover:underline"
      >
        Back to sign up options
      </button>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={loginHref} className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  );
}

function signupEarlyView({
  waitlist, showEmailForm, showWhatsApp, onSuccess, loginHref, openEmail, openWhatsApp, closeWhatsApp,
}: {
  waitlist: boolean; showEmailForm: boolean; showWhatsApp: boolean;
  onSuccess?: () => void; loginHref: string;
  openEmail: () => void; openWhatsApp: () => void; closeWhatsApp: () => void;
}) {
  if (showEmailForm) return null;
  if (waitlist && !showWhatsApp) return <WaitlistPicker onEmail={openEmail} onWhatsApp={openWhatsApp} />;
  if (WHATSAPP_SIGNIN) return <WhatsAppFirst onSuccess={onSuccess} loginHref={loginHref} onEmail={openEmail} />;
  if (showWhatsApp) {
    return (
      <Card className="p-5 sm:p-6">
        <WhatsAppAuth mode="signup" onBack={closeWhatsApp} onSuccess={onSuccess} legal={<LegalConsent />} />
      </Card>
    );
  }
  return <ProviderPicker loginHref={loginHref} onEmail={openEmail} onWhatsApp={openWhatsApp} />;
}

function WaitlistPicker({ onEmail, onWhatsApp }: { onEmail: () => void; onWhatsApp: () => void }) {
  const row = "h-12 w-full rounded-xl text-[15px] font-medium";
  return (
    <Card className="p-5 sm:p-6">
      <p className="mb-4 text-center text-[15px] text-foreground">{INVITE_COPY.waitlistWith}</p>
      <div className="flex flex-col gap-3">
        <AppleAuthButton />
        <GoogleAuthButton mode="signup" compact className={row} />
        <LinkedInAuthButton mode="signup" compact className={row} />
        {WHATSAPP_SIGNIN ? (
          <Button type="button" variant="outline" className={`gap-2 ${row}`} onClick={onWhatsApp}>
            <WhatsAppIcon className="h-5 w-5 shrink-0" />
            <span>WhatsApp</span>
          </Button>
        ) : null}
        <Button type="button" variant="outline" className={row} onClick={onEmail}>{OTHER_WAYS_COPY.email}</Button>
      </div>
      <LegalConsent />
    </Card>
  );
}

function WhatsAppFirst({ onSuccess, loginHref, onEmail }: { onSuccess?: () => void; loginHref: string; onEmail: () => void }) {
  return (
    <Card className="p-6 sm:p-7">
      <WhatsAppAuth mode="signup" first onSuccess={onSuccess} legal={<LegalConsent />}
        after={(
          <>
            <OtherWays mode="signup" onEmail={onEmail} />
            <p className="text-center text-sm">
              Already have an account?{" "}
              <Link href={loginHref} className="font-medium text-primary hover:underline">Sign in</Link>
            </p>
          </>
        )} />
    </Card>
  );
}

function ProviderPicker({ loginHref, onEmail, onWhatsApp }: { loginHref: string; onEmail: () => void; onWhatsApp: () => void }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col">
        {WHATSAPP_SIGNIN ? (
          <Button type="button" className="mb-3 w-full gap-2 bg-foreground font-medium text-background hover:bg-foreground/90" onClick={onWhatsApp}>
            <WhatsAppIcon className="h-5 w-5 shrink-0" />
            <span>{WHATSAPP_AUTH_COPY.signUp}</span>
          </Button>
        ) : null}
        <LinkedInAuthButton mode="signup" />
        <GoogleAuthButton mode="signup" className="mt-3" />
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">or</span>
          </div>
        </div>
        <Button type="button" variant="default" className="w-full font-medium" onClick={onEmail}>Sign up with email</Button>
      </div>
      <LegalConsent />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={loginHref} className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </Card>
  );
}

function signupReady(name: string, password: string, confirmPassword: string, termsAccepted: boolean) {
  if (!name.trim()) {
    toast.error("Name is required.");
    return false;
  }
  if (password.length < 6) {
    toast.error("Password must be at least 6 characters.");
    return false;
  }
  if (password !== confirmPassword) {
    toast.error("Passwords do not match.");
    return false;
  }
  if (!termsAccepted) {
    toast.error("You must accept the Terms of Service and Privacy Policy to create an account.");
    return false;
  }
  return true;
}

async function createAccount(email: string, password: string, name: string) {
  const res = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name, terms_accepted: true }),
  });
  const resData = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false as const,
      status: res.status,
      code: resData?.code as string | undefined,
      message: resData?.error as string | undefined,
    };
  }
  return {
    ok: true as const,
    accessToken: resData.access_token as string | undefined,
    refreshToken: resData.refresh_token as string | undefined,
  };
}

function refuseSignup(
  created: { status: number; code?: string; message?: string },
  loginHref: string,
  push: (href: string) => void,
) {
  if (created.code === "TERMS_NOT_ACCEPTED") {
    toast.error("You must accept the Terms of Service and Privacy Policy to register.");
    return;
  }
  if (created.code === "EMAIL_IN_USE" || created.status === 409) {
    toast.error("This email is already registered. Please sign in instead.");
    push(loginHref);
    return;
  }
  toast.error(created.message ?? "Registration failed. Please try again.");
}

async function openSignupSession(
  supabase: ReturnType<typeof createClient>,
  accessToken: string | undefined,
  refreshToken: string | undefined,
) {
  if (!accessToken || !refreshToken) return;
  await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
}

async function confirmSignupSession() {
  try {
    await fetch("/api/auth/confirm-session", { method: "POST", credentials: "include" });
  } catch {
    /* non-fatal */
  }
}

function leaveAfterSignup(onSuccess?: () => void) {
  if (onSuccess) {
    onSuccess();
    return;
  }
  const back = sameSitePath(new URLSearchParams(window.location.search).get("redirectTo"));
  window.location.replace(back || "/chat");
}

/**
 * Frictionless legal consent — sits above the submit CTA and tells the user
 * that clicking it constitutes acceptance. Per spec we deliberately don't
 * gate submission on a checkbox; the descriptive claim is sufficient.
 * Links open in a new tab so the auth flow isn't lost.
 */
function LegalConsent() {
  return (
    <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
      By signing up, you agree to our{" "}
      <Link
        href="/terms"
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary hover:underline"
      >
        Terms of Service
      </Link>{" "}
      and{" "}
      <Link
        href="/privacy"
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary hover:underline"
      >
        Privacy Policy
      </Link>
      .
    </p>
  );
}

