"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function Column({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-tutor-panel=""
      className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col bg-white text-[#121212]"
      style={{ fontFamily: FONT, fontSize: 18, lineHeight: 1.45 }}
    >
      {children}
    </div>
  );
}

export function Title({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="m-0 text-[34px] font-bold leading-[1.15] tracking-[-0.02em]">
      {children}
    </h1>
  );
}

export function MainButton({
  children,
  disabled,
  onClick,
  href,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  href?: string;
}) {
  const cls =
    "flex min-h-[60px] w-full items-center justify-center rounded-2xl bg-[#121212] px-5 text-[19px] font-semibold text-white disabled:opacity-35";
  if (href && !disabled) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

export function QuietButton({
  children,
  onClick,
  href,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const cls =
    "flex min-h-[52px] w-full items-center justify-center text-[18px] font-semibold text-[#121212]";
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return (
    <button type="button" className={cls} onClick={onClick}>
      {children}
    </button>
  );
}

export function Back({ href, label }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      aria-label={label ? undefined : "Back"}
      className="inline-flex min-h-[44px] min-w-[44px] items-center gap-0.5 text-[18px] font-medium text-[#121212]"
    >
      <span aria-hidden="true">‹</span>
      {label ? <span>{label}</span> : null}
    </Link>
  );
}

export function StepBar({ step, back }: { step: number; back?: string }) {
  return (
    <div className="flex h-16 items-center gap-3 px-4">
      {back ? <Back href={back} /> : <span className="w-11" />}
      <div
        role="img"
        aria-label={`Step ${step} of 4`}
        className="grid flex-1 grid-cols-4 gap-1.5"
      >
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className="h-1 rounded-sm"
            style={{ background: n <= step ? "#121212" : "#e6e6e6" }}
          />
        ))}
      </div>
      <span className="w-11" />
    </div>
  );
}

const TABS = [
  ["/admin", "Students"],
  ["/admin/money", "Money"],
  ["/admin/you", "You"],
] as const;

export function Tabs() {
  const path = usePathname() || "";
  return (
    <nav
      aria-label="Panel"
      className="grid grid-cols-3 border-t border-[#ececec] px-2 pb-5 pt-1.5"
    >
      {TABS.map(([href, label]) => {
        const on = href === "/admin" ? path === "/admin" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className="flex min-h-[56px] items-center justify-center text-[14px] font-semibold"
            style={{ color: on ? "#121212" : "#6b6b6b" }}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Bottom({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-1 px-6 pb-4 pt-3">{children}</div>;
}
