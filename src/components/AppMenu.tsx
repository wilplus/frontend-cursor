"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LogOut, Menu, Settings, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isNativeApp } from "@/lib/auth/nativeSignIn";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { uiText } from "@/lib/uiLocale";

/** The blog and chat share the same account actions. */
export const MENU_ITEM_CLASS =
  "block w-full px-4 py-3.5 text-left font-semibold text-foreground hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none";

/** The row of the page you are on keeps the hover look for good (founder
 *  2026-10-07: "when you are on the page show it orange text light orange
 *  background not only when you hover over it"). */
const MENU_ITEM_CURRENT_CLASS = "bg-accent text-accent-foreground";

/** Signed in, the menu as redesigned (backend N367, the "One bar" prototype,
 *  locked 2026-11-03): one row each, an iPhone-Settings-style icon on the
 *  left, rounded, no rules but the one above Sign out. */
const ROW_CLASS =
  "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-[15px] font-medium text-foreground hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none";

const ICON_TONE = {
  blue: "bg-gradient-to-b from-[#3B8BFF] to-[#1F6FEB] text-white",
  grey: "bg-gradient-to-b from-[#A2A2A7] to-[#7C7C82] text-white",
  gold: "bg-gradient-to-b from-[#FFF1C2] to-[#FFE08A] text-[#7A4A00]",
  red: "bg-gradient-to-b from-[#FF6B66] to-[#E5484D] text-white",
  dark: "bg-foreground text-background",
} as const;

function MenuIcon({ tone, children }: { tone: keyof typeof ICON_TONE; children: React.ReactNode }) {
  return (
    <span aria-hidden className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px]", ICON_TONE[tone])}>
      {children}
    </span>
  );
}

const MENU_ID = "app-header-menu";

export interface AppMenuProps {
  /** "unknown" renders the trigger but no menu body — the host is still
   *  resolving the session and a flash of the guest menu would be a lie. */
  authState: "unknown" | "anonymous" | "signed_in";
  /** Shown as the first row when signed in. Intake captures no name, so this
   *  is the linked-account email; hidden when unavailable. */
  userEmail?: string | null;
  /** Pre-formatted token balance for the menu row (e.g. "12,000 · 30 Aug"), or
   *  null when pricing is off / the balance is unreadable. A LABEL, not a
   *  number: the host owns the wallet read and the formatting, this owns the
   *  chrome — the split that keeps the blog mount ignorant of pricing. */
  tokensLabel?: string | null;
  onLogout?: () => void;
  loggingOut?: boolean;
  /** Where "Lab" goes. The blog links into the product; the lab itself is
   *  already there, so its mount passes null and the row is omitted. */
  labHref?: string | null;
  /** Signed-in privacy/consent management surface. */
  dataConsentHref?: string | null;
  /** The account's name, when it has one; the email is shown under it. */
  userName?: string | null;
  above?: boolean;
  inline?: boolean;
}

export default function AppMenu({
  authState,
  userEmail,
  tokensLabel,
  onLogout,
  loggingOut,
  labHref,
  dataConsentHref,
  userName,
  above,
  inline,
}: AppMenuProps) {
  const filled = menuDefaults({ userEmail, tokensLabel, loggingOut, labHref, dataConsentHref, userName, above, inline });
  userEmail = filled.userEmail;
  tokensLabel = filled.tokensLabel;
  loggingOut = filled.loggingOut;
  labHref = filled.labHref;
  dataConsentHref = filled.dataConsentHref;
  userName = filled.userName;
  above = filled.above;
  inline = filled.inline;
  const [open, setOpen] = useState(false);
  // In the iPhone app there is no website footer (backend N674 item 1): its
  // About us, Blog and Privacy rows are here instead, with the same names.
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isNativeApp()), []);
  const locale = useUiLocale();
  const pathname = usePathname();
  // An in-app row for the current page: marked, and announced as the page.
  const current = (href: string) => currentMark(pathname, href, MENU_ITEM_CLASS);
  const row = (href: string) => currentMark(pathname, href, ROW_CLASS);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const openByKeyboardRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    const trigger = buttonRef.current;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open]);

  useEffect(() => {
    if (open && openByKeyboardRef.current && firstLinkRef.current) {
      const t = requestAnimationFrame(() => {
        firstLinkRef.current?.focus();
        openByKeyboardRef.current = false;
      });
      return () => cancelAnimationFrame(t);
    }
  }, [open]);

  if (authState === "unknown") return <div className="h-10" aria-hidden />;

  const signedIn = authState === "signed_in";
  // Lab is first, so it takes the keyboard-open focus whenever it is drawn.
  let claimedFirst = false;
  const firstRef = () => {
    if (claimedFirst) return undefined;
    claimedFirst = true;
    return firstLinkRef;
  };
  const close = () => setOpen(false);

  return (
    <div className={menuShell(inline)} ref={menuRef}>
      <MenuTrigger inline={inline} open={open} locale={locale} buttonRef={buttonRef}
        onToggle={() => setOpen((o) => !o)}
        onKey={() => { openByKeyboardRef.current = true; }} />
      <MenuPanel show={inline || open} inline={inline} above={above}>
        {signedIn ? (
          <SignedInRows
            userName={userName} userEmail={userEmail} labHref={labHref} dataConsentHref={dataConsentHref}
            inApp={inApp} locale={locale} loggingOut={loggingOut} onLogout={onLogout}
            row={row} firstRef={firstRef} close={close} />
        ) : (
          <GuestRows labHref={labHref} locale={locale} current={current} firstRef={firstRef} close={close} />
        )}
      </MenuPanel>
    </div>
  );
}

function menuDefaults(props: {
  userEmail?: string | null; tokensLabel?: string | null; loggingOut?: boolean;
  labHref?: string | null; dataConsentHref?: string | null; userName?: string | null;
  above?: boolean; inline?: boolean;
}) {
  return {
    userEmail: props.userEmail ?? null,
    tokensLabel: props.tokensLabel ?? null,
    loggingOut: props.loggingOut ?? false,
    labHref: props.labHref ?? null,
    dataConsentHref: props.dataConsentHref ?? null,
    userName: props.userName ?? null,
    above: props.above ?? false,
    inline: props.inline ?? false,
  };
}

function currentMark(pathname: string, href: string, base: string) {
  if (pathname !== href) return { className: base };
  return { className: cn(base, MENU_ITEM_CURRENT_CLASS), "aria-current": "page" as const };
}

function menuShell(inline: boolean) {
  return inline ? "w-full" : "relative flex shrink-0";
}

function MenuTrigger({
  inline, open, locale, buttonRef, onToggle, onKey,
}: {
  inline: boolean; open: boolean; locale: ReturnType<typeof useUiLocale>;
  buttonRef: RefObject<HTMLButtonElement | null>; onToggle: () => void; onKey: () => void;
}) {
  if (inline) return null;
  return (
    <Button
      ref={buttonRef}
      variant="outline"
      size="icon"
      onClick={onToggle}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onKey(); }}
      aria-label={uiText(locale, open ? "closeMenu" : "openMenu")}
      aria-expanded={open}
      aria-haspopup="true"
      aria-controls={open ? MENU_ID : undefined}
      className="h-10 w-10"
    >
      <Menu className="h-5 w-5" />
    </Button>
  );
}

function MenuPanel({ show, inline, above, children }: { show: boolean; inline: boolean; above: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <div
      id={inline ? undefined : MENU_ID}
      className={inline ? "w-full" : cn("absolute z-50 w-[280px] max-w-[calc(100vw-24px)] rounded-2xl border bg-card p-2 shadow-lg",
        above ? "bottom-full left-0 mb-2 max-h-[70dvh] overflow-y-auto" : "right-0 top-full mt-2")}
    >
      {children}
    </div>
  );
}

function SignedInRows({
  userName, userEmail, labHref, dataConsentHref, inApp, locale, loggingOut, onLogout, row, firstRef, close,
}: {
  userName: string | null; userEmail: string | null; labHref: string | null; dataConsentHref: string | null;
  inApp: boolean; locale: ReturnType<typeof useUiLocale>; loggingOut: boolean; onLogout?: () => void;
  row: (href: string) => { className: string; "aria-current"?: "page" };
  firstRef: () => RefObject<HTMLAnchorElement | null> | undefined; close: () => void;
}) {
  return (
    <>
      <div className="mb-1 flex items-center gap-3 border-b border-border px-2.5 pb-3 pt-2">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#9FC1AE] text-[16px] font-semibold text-white">
          {(Array.from((userName || userEmail || "").trim())[0] ?? "").toUpperCase()}
        </span>
        <span className="min-w-0">
          {userName ? <span className="block truncate text-[15px] font-semibold text-foreground">{userName}</span> : null}
          {userEmail ? <span className="block truncate text-[12.5px] text-muted-foreground" title={userEmail}>{userEmail}</span> : null}
        </span>
      </div>
      {labHref ? (
        <Link ref={firstRef()} href={labHref} {...row(labHref)} onClick={close}>
          <MenuIcon tone="dark"><Home className="h-[18px] w-[18px]" /></MenuIcon>
          <span className="flex-1">Lab</span>
        </Link>
      ) : null}
      {dataConsentHref ? (
        <Link ref={firstRef()} href={dataConsentHref} {...row(dataConsentHref)} onClick={close}>
          <MenuIcon tone="grey"><Settings className="h-[18px] w-[18px]" /></MenuIcon>
          <span className="flex-1">{uiText(locale, "accountSettings")}</span>
        </Link>
      ) : null}
      {inApp ? <PrivacyRow locale={locale} row={row} firstRef={firstRef} close={close} /> : null}
      <div className="mx-1.5 my-1 h-px bg-border" />
      <button type="button" onClick={onLogout} disabled={loggingOut}
        className={cn(ROW_CLASS, "text-[#B42318] dark:text-[#ff6b5f] disabled:opacity-50")}>
        <MenuIcon tone="red"><LogOut className="h-[18px] w-[18px]" /></MenuIcon>
        <span className="flex-1">{uiText(locale, loggingOut ? "signingOut" : "signOut")}</span>
      </button>
    </>
  );
}

function PrivacyRow({
  locale, row, firstRef, close,
}: {
  locale: ReturnType<typeof useUiLocale>;
  row: (href: string) => { className: string; "aria-current"?: "page" };
  firstRef: () => RefObject<HTMLAnchorElement | null> | undefined; close: () => void;
}) {
  return (
    <>
      <div className="mx-1.5 my-1 h-px bg-border" />
      <Link ref={firstRef()} href="/privacy" prefetch={false} {...row("/privacy")} onClick={close}>
        <MenuIcon tone="grey"><Shield className="h-[18px] w-[18px]" /></MenuIcon>
        <span className="flex-1">{uiText(locale, "footerPrivacy")}</span>
      </Link>
    </>
  );
}

function GuestRows({
  labHref, locale, current, firstRef, close,
}: {
  labHref: string | null; locale: ReturnType<typeof useUiLocale>;
  current: (href: string) => { className: string; "aria-current"?: "page" };
  firstRef: () => RefObject<HTMLAnchorElement | null> | undefined; close: () => void;
}) {
  return (
    <>
      {labHref ? <Link ref={firstRef()} href={labHref} {...current(labHref)} onClick={close}>Lab</Link> : null}
      <Link href="/login" className={MENU_ITEM_CLASS} onClick={close}>{uiText(locale, "logIn")}</Link>
    </>
  );
}
