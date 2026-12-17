"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home, Menu, PanelLeft, Target, Users, X,
} from "lucide-react";
import Logo from "@/components/Logo";
import { probeAdmin, rememberedAdmin } from "@/components/admin/AdminGate";
import { withSessionBearer } from "@/lib/api/sessionBearer";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  AdminMenu — one menu around every admin page (founder 2026-10-14, from the  */
/*  approved admin-panel prototype). Left column on a computer, collapsible to  */
/*  icons; on a phone a top bar with a menu button that slides it in. The pages */
/*  themselves stay as they are. Shown only to an admin (same probe as          */
/*  AdminGate); every page and endpoint still checks for itself.                */
/* -------------------------------------------------------------------------- */

type Item = [href: string, label: string, Icon: typeof Home];

// The training corpus row is gone (N778).
// The left menu keeps Home, Users and Rings (N827). Exercise library, Speaking
// errors and Project deletions stay as pages; they are not rows here.
const GROUPS: [string, Item[]][] = [
  ["Overview", [
    ["/admin", "Home", Home],
  ]],
  ["People", [
    ["/admin/users", "Users", Users],
  ]],
  ["Product", [
    ["/admin/rings", "Rings", Target],
  ]],
];

const COLLAPSED_KEY = "willab:admin-menu-collapsed";

export default function AdminMenu({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const [admin, setAdmin] = useState(false);
  const [founder, setFounder] = useState<boolean | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (rememberedAdmin()) setAdmin(true);
    let live = true;
    void probeAdmin("menu").then((ok) => live && setAdmin(ok));
    void withSessionBearer({ cache: "no-store" })
      .then((init) => fetch("/api/v2/admin/whoami", init))
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => live && setFounder(Boolean(body && body.founder !== false && body.admin)))
      .catch(() => live && setFounder(false));
    try {
      setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
    } catch {
      /* storage blocked: menu starts open */
    }
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, c ? "0" : "1");
      } catch {
        /* not remembered */
      }
      return !c;
    });
  };

  const nav = (
    <nav aria-label="Admin" className="flex h-full flex-col gap-4 overflow-y-auto px-2.5 py-3.5">
      {GROUPS.map(([title, items]) => {
        const shown = items.filter(([href]) => href !== "/admin/rings" || founder !== false);
        if (!shown.length) return null;
        return (
        <div key={title} className="grid gap-0.5">
          <h4 className={cn("px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-muted-foreground", collapsed && "md:hidden")}>
            {title}
          </h4>
          {shown.map(([href, label, Icon]) => {
            const current = href === "/admin"
              ? pathname === "/admin"
              : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link key={href} href={href} prefetch={false} title={label} aria-current={current ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 whitespace-nowrap rounded-[10px] px-2.5 py-2 text-sm font-medium text-muted-foreground no-underline hover:bg-muted hover:text-foreground",
                  current && "bg-muted text-foreground",
                  collapsed && "md:justify-center"
                )}>
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                <span className={cn(collapsed && "md:hidden")}>{label}</span>
              </Link>
            );
          })}
        </div>
        );
      })}
      <button type="button" onClick={toggleCollapsed} title="Collapse menu"
        className={cn("mt-auto hidden items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground md:flex", collapsed && "justify-center")}>
        <PanelLeft className="h-[18px] w-[18px] shrink-0" aria-hidden />
        <span className={cn(collapsed && "hidden")}>Collapse menu</span>
      </button>
    </nav>
  );

  // One tree whether or not the menu shows (founder 2026-10-14, speed plan):
  // the page always sits in the same wrapper, so the menu appearing after the
  // admin check never remounts the page and its requests never run twice.
  return (
    <div className={admin ? "flex min-h-dvh flex-col md:flex-row" : undefined}>
      {admin && (
        <>
          {/* Phone: a top bar with the menu button. */}
          <div className="sticky top-0 z-20 flex h-14 items-center gap-2.5 border-b border-border bg-background px-4 md:hidden">
            <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-[10px] hover:bg-muted">
              <Menu className="h-5 w-5" aria-hidden />
            </button>
            <Logo size="sm" />
            <span className="rounded-full border border-border px-2 text-[13px] font-medium text-muted-foreground">Admin</span>
          </div>
          {open && (
            <div className="fixed inset-0 z-30 md:hidden">
              <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/35" onClick={() => setOpen(false)} />
              <div className="absolute inset-y-0 left-0 w-[280px] border-r border-border bg-background">
                <button type="button" aria-label="Close menu" onClick={() => setOpen(false)}
                  className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-[10px] hover:bg-muted">
                  <X className="h-5 w-5" aria-hidden />
                </button>
                {nav}
              </div>
            </div>
          )}
          {/* Computer: the left column. */}
          <aside className={cn("sticky top-0 hidden h-dvh shrink-0 border-r border-border md:block", collapsed ? "w-16" : "w-60")}>
            {nav}
          </aside>
        </>
      )}
      <div className={admin ? "min-w-0 flex-1" : undefined}>{children}</div>
    </div>
  );
}
